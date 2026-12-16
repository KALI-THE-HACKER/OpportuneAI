"""Shared Obscura CDP browser session helper for scrapers."""

import os
import shutil
import socket
import subprocess
import time
from contextlib import contextmanager
from typing import Iterator
from urllib.error import URLError
from urllib.request import urlopen


def _find_free_port() -> int:
    """Bind an ephemeral localhost port and return its port number."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def _wait_for_cdp(cdp_url: str, timeout: float = 15.0) -> None:
    """Poll Obscura's CDP /json/version endpoint until it responds."""
    deadline = time.monotonic() + timeout
    version_url = f"{cdp_url.rstrip('/')}/json/version"
    last_err: Exception | None = None
    while time.monotonic() < deadline:
        try:
            with urlopen(version_url, timeout=1.0) as resp:
                if resp.status == 200:
                    return
        except (URLError, OSError) as exc:
            last_err = exc
        time.sleep(0.15)
    raise TimeoutError(
        f"Obscura CDP server at {cdp_url} did not become ready within {timeout}s: {last_err}"
    )


@contextmanager
def obscura_session(
    startup_timeout: float = 15.0,
) -> Iterator[tuple]:
    """
    Yield `(browser, context, page)` connected to an Obscura CDP server.

    If `OBSCURA_CDP_URL` is set, connects to that running server; otherwise
    spawns `obscura serve --port <ephemeral>` and terminates it on exit.
    """
    from patchright.sync_api import sync_playwright

    external_cdp_url = os.getenv("OBSCURA_CDP_URL", "").strip()
    proc: subprocess.Popen | None = None

    if external_cdp_url:
        cdp_url = external_cdp_url
        _wait_for_cdp(cdp_url, timeout=startup_timeout)
    else:
        obscura_bin = os.getenv("OBSCURA_BIN", "").strip() or shutil.which("obscura")
        if not obscura_bin:
            raise FileNotFoundError(
                "Obscura binary not found. Install 'obscura' on PATH or set OBSCURA_BIN / OBSCURA_CDP_URL."
            )
        port = _find_free_port()
        cdp_url = f"http://127.0.0.1:{port}"
        proc = subprocess.Popen(
            [obscura_bin, "serve", "--port", str(port)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
        )
        try:
            _wait_for_cdp(cdp_url, timeout=startup_timeout)
        except Exception:
            proc.terminate()
            proc.wait(timeout=5)
            raise

    pw = sync_playwright().start()
    browser = None
    try:
        browser = pw.chromium.connect_over_cdp(cdp_url)
        context = browser.contexts[0] if browser.contexts else browser.new_context()
        page = context.new_page()
        yield browser, context, page
    finally:
        if browser is not None:
            try:
                browser.close()
            except Exception:
                pass
        try:
            pw.stop()
        except Exception:
            pass
        if proc is not None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=5)
