import { ApiError, apiBlobCall, apiCall } from "./client";

export interface ResumeData {
  fileName: string;
  uploadedAt: string;
  sizeKb: number;
  status: "processed" | "processing" | "failed";
  extractedSkills: string[];
  experienceLevel: string;
  yearsTotal: number;
  confidence: number;
}

export interface TailoredResumeExperience {
  role: string;
  company: string;
  duration: string;
  location: string;
  bullets: string[];
}

export interface TailoredResumeProject {
  name: string;
  tech_stack: string[];
  bullets: string[];
}

export interface TailoredResumeEducation {
  degree: string;
  institution: string;
  year: string;
  details?: string | null;
}

export interface TailoredResume {
  full_name: string;
  headline: string;
  contact_line: string;
  summary: string;
  skills: string[];
  experience: TailoredResumeExperience[];
  projects: TailoredResumeProject[];
  education: TailoredResumeEducation[];
  certifications: string[];
  tailoring_notes: string[];
}

export interface TailorResumeResponse {
  resume: TailoredResume;
  plainText: string;
  sourceFileName: string;
}

export type ResumeExportFormat = "pdf" | "docx" | "txt";

export const resumeApi = {
  async get(): Promise<ResumeData | null> {
    try {
      return await apiCall<ResumeData>("/api/resume");
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },
  async upload(file: File): Promise<ResumeData> {
    console.log("[resumeApi] Uploading resume to /api/resume/upload:", file.name, file.size);
    const formData = new FormData();
    formData.append("file", file);
    return apiCall<ResumeData>("/api/resume/upload", {
      method: "POST",
      body: formData,
    });
  },
  async remove(): Promise<void> {
    await apiCall<void>("/api/resume", { method: "DELETE" });
  },
  async getDownloadUrl(): Promise<{ downloadUrl: string }> {
    return apiCall<{ downloadUrl: string }>("/api/resume/download");
  },
  async tailor(params: {
    jobId: string;
    customInstructions?: string;
    file?: File | null;
  }): Promise<TailorResumeResponse> {
    const formData = new FormData();
    formData.append("job_id", params.jobId);
    if (params.customInstructions?.trim()) {
      formData.append("custom_instructions", params.customInstructions.trim());
    }
    if (params.file) {
      formData.append("file", params.file);
    }
    return apiCall<TailorResumeResponse>("/api/resume/tailor", {
      method: "POST",
      body: formData,
    });
  },
  async downloadTailored(params: {
    resume: TailoredResume;
    format: ResumeExportFormat;
    company?: string;
    jobTitle?: string;
  }): Promise<Blob> {
    return apiBlobCall("/api/resume/tailor/download", {
      method: "POST",
      body: JSON.stringify({
        resume: params.resume,
        format: params.format,
        company: params.company,
        job_title: params.jobTitle,
      }),
    });
  },
};
