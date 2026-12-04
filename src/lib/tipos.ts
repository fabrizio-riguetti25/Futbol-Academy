export type Rol = "padre" | "personal" | "admin";
export type EstadoAlumno = "al_dia" | "por_vencer" | "sin_mensualidad" | "inactivo";
export type EstadoPago = "revision" | "aprobado" | "rechazado";
export type MetodoPago = "yape" | "plin" | "transferencia" | "efectivo";

export type Perfil = {
  id: string;
  nombres: string;
  apellidos: string;
  dni: string | null;
  celular: string | null;
  rol: Rol;
};

export type Alumno = {
  id: string;
  apoderado_id: string | null;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string;
  sede_id: string;
  plan_id: string;
  codigo: string;
  matricula_pagada: boolean;
  clases_restantes: number;
  vence: string | null;
  activo: boolean;
  notas: string | null;
  creado_en: string;
  estado: EstadoAlumno;
  edad: number;
  plan_nombre: string;
  plan_precio: number;
  plan_clases: number;
  sede_nombre: string;
  apoderado: string | null;
  celular_contacto: string | null;
};

export type Pago = {
  id: string;
  alumno_id: string;
  plan_id: string;
  mensualidad: number;
  matricula: number;
  monto: number;
  metodo: MetodoPago;
  captura_path: string | null;
  estado: EstadoPago;
  motivo_rechazo: string | null;
  presencial: boolean;
  periodo_inicio: string | null;
  periodo_fin: string | null;
  creado_en: string;
  revisado_en: string | null;
  alumnos?: { nombres: string; apellidos: string; codigo: string } | null;
};

export type Cotizacion = {
  alumno_id: string;
  plan_id: string;
  plan: string;
  clases: number;
  mensualidad: number;
  matricula: number;
  incluye_matricula: boolean;
  total: number;
};

export const ESTADO_ALUMNO: Record<EstadoAlumno, { texto: string; clase: string }> = {
  al_dia: { texto: "Al día", clase: "bg-[#e3f3ea] text-[#145c33]" },
  por_vencer: { texto: "Por vencer", clase: "bg-[#fff1da] text-[#7a4300]" },
  sin_mensualidad: { texto: "Sin mensualidad", clase: "bg-[#fde8ea] text-[#9c1527]" },
  inactivo: { texto: "Inactivo", clase: "bg-malla text-niebla" },
};

export const ESTADO_PAGO: Record<EstadoPago, { texto: string; clase: string }> = {
  revision: { texto: "En revisión", clase: "bg-[#fff1da] text-[#7a4300]" },
  aprobado: { texto: "Aprobado", clase: "bg-[#e3f3ea] text-[#145c33]" },
  rechazado: { texto: "Rechazado", clase: "bg-[#fde8ea] text-[#9c1527]" },
};

export const METODO: Record<MetodoPago, string> = {
  yape: "Yape",
  plin: "Plin",
  transferencia: "Transferencia",
  efectivo: "Efectivo",
};
