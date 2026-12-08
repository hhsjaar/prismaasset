"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";

export function BarTingkat({ data }: { data: { nama: string; jumlah: number; warna: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#e2ded7" />
        <XAxis dataKey="nama" tickLine={false} axisLine={false} fontSize={12} stroke="#6e675e" />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="#6e675e" />
        <Tooltip cursor={{ fill: "#f0eeea" }} contentStyle={{ borderRadius: 8, border: "1px solid #e2ded7", fontSize: 12 }} />
        <Bar dataKey="jumlah" name="Temuan" radius={[6, 6, 0, 0]} maxBarSize={56}>
          {data.map((d) => <Cell key={d.nama} fill={d.warna} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function BarKomponen({ data }: { data: { nama: string; jumlah: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 34)}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid horizontal={false} stroke="#e2ded7" />
        <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="#6e675e" />
        <YAxis type="category" dataKey="nama" width={130} tickLine={false} axisLine={false} fontSize={12} stroke="#3b3833" />
        <Tooltip cursor={{ fill: "#f0eeea" }} contentStyle={{ borderRadius: 8, border: "1px solid #e2ded7", fontSize: 12 }} />
        <Bar dataKey="jumlah" name="Temuan" fill="#335684" radius={[0, 6, 6, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
