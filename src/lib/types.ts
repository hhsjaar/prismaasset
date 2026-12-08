export type Peran = "admin" | "user" | "teknisi";
export type Profil = {
  id: string;
  nama: string;
  email: string;
  peran: Peran;
  aktif: boolean;
  boleh_sahkan_rab: boolean;
  jabatan: string | null;
  telepon: string | null;
};
export type ActionState = { ok?: boolean; error?: string; message?: string } | undefined;
