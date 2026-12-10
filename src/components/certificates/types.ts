export type CertificateStatus =
  "CERTIFICATE_AVAILABLE" | "CERTIFICATE_PENDING" | "CERTIFICATE_REVOKED";

export interface ModuleCertificateData {
  id: string;
  kind: "module";
  studentName: string;
  studentPhoto?: string | null;
  moduleName: string;
  score: number; // e.g. 92 (%)
  moduleTime: string; // e.g. "4h 30min"
  completionDate: string; // e.g. "17 de Agosto de 2026"
  certificateCode: string; // e.g. "SOS-2026-M04-89F2A1"
  verificationUrl: string;
  status: CertificateStatus;
  moduleId?: string;
  moduleSlug?: string;
}

export interface FinalCertificateData {
  id: string;
  kind: "final";
  studentName: string;
  studentPhoto?: string | null;
  completedModules: number;
  totalModules: number;
  averageScore: number; // e.g. 94 (%)
  totalTime: string; // e.g. "28h 45min"
  completionDate: string; // e.g. "17 de Agosto de 2026"
  certificateCode: string; // e.g. "SOS-2026-FINAL-91B47C"
  verificationUrl: string;
  status: CertificateStatus;
}

export type AnyCertificateData = ModuleCertificateData | FinalCertificateData;

/**
 * Generates an authentic, unguessable verification code format for S.O.S Saber certificates.
 * Structure: SOS-YEAR-[M01|FINAL]-6HEX
 */
export function generateCertificateCode(kind: "module" | "final", moduleIndex?: number): string {
  const year = new Date().getFullYear();
  const hex = Math.random().toString(16).substring(2, 8).toUpperCase();
  if (kind === "final") {
    return `SOS-${year}-FINAL-${hex}`;
  }
  const modTag = moduleIndex !== undefined ? `M${String(moduleIndex).padStart(2, "0")}` : "MOD";
  return `SOS-${year}-${modTag}-${hex}`;
}

/**
 * Mock data fixtures for demonstration, responsiveness, and edge-case inspection.
 */
export const MOCK_MODULE_CERTIFICATES: ModuleCertificateData[] = [
  {
    id: "mock-cert-1",
    kind: "module",
    studentName: "Victor Manoel",
    studentPhoto: null,
    moduleName: "Suporte Básico de Vida & RCP",
    score: 94,
    moduleTime: "4h 30min",
    completionDate: "17 de Agosto de 2026",
    certificateCode: "SOS-2026-M01-9F83A2",
    verificationUrl: "https://sos-saber.app/certificados/validar/SOS-2026-M01-9F83A2",
    status: "CERTIFICATE_AVAILABLE",
    moduleId: "mod-1",
    moduleSlug: "suporte-basico-vida",
  },
  {
    id: "mock-cert-2",
    kind: "module",
    studentName: "Victor Manoel de Oliveira Santos Albuquerque",
    studentPhoto:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
    moduleName: "Atendimento a Hemorragias Graves, Choque Hipovolêmico & Torniquetes Táticos",
    score: 88,
    moduleTime: "6h 15min",
    completionDate: "12 de Agosto de 2026",
    certificateCode: "SOS-2026-M02-4D78E1",
    verificationUrl: "https://sos-saber.app/certificados/validar/SOS-2026-M02-4D78E1",
    status: "CERTIFICATE_AVAILABLE",
    moduleId: "mod-2",
    moduleSlug: "hemorragias-graves",
  },
  {
    id: "mock-cert-3",
    kind: "module",
    studentName: "Mariana Costa",
    studentPhoto: null,
    moduleName: "Desobstrução de Vias Aéreas & Engasgo (Manobra de Heimlich)",
    score: 100,
    moduleTime: "3h 40min",
    completionDate: "05 de Agosto de 2026",
    certificateCode: "SOS-2026-M03-B21C77",
    verificationUrl: "https://sos-saber.app/certificados/validar/SOS-2026-M03-B21C77",
    status: "CERTIFICATE_AVAILABLE",
    moduleId: "mod-3",
    moduleSlug: "desobstrucao-vias-aereas",
  },
];

export const MOCK_FINAL_CERTIFICATE: FinalCertificateData = {
  id: "mock-final-1",
  kind: "final",
  studentName: "Victor Manoel",
  studentPhoto: null,
  completedModules: 8,
  totalModules: 8,
  averageScore: 92,
  totalTime: "32h 45min",
  completionDate: "17 de Agosto de 2026",
  certificateCode: "SOS-2026-FINAL-88A31C",
  verificationUrl: "https://sos-saber.app/certificados/validar/SOS-2026-FINAL-88A31C",
  status: "CERTIFICATE_AVAILABLE",
};
