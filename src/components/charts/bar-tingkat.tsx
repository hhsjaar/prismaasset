"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";

export function BarTingkat({ data }: { data: { nama: string; jumlah: number; warna: string }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#eadcc8" />
        <XAxis dataKey="nama" tickLine={false} axisLine={false} fontSize={12} stroke="#695749" />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="#695749" />
        <Tooltip cursor={{ fill: "#f4ede1" }} contentStyle={{ borderRadius: 8, border: "1px solid #eadcc8", fontSize: 12 }} />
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
        <CartesianGrid horizontal={false} stroke="#eadcc8" />
        <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} stroke="#695749" />
        <YAxis type="category" dataKey="nama" width={130} tickLine={false} axisLine={false} fontSize={12} stroke="#3d3029" />
        <Tooltip cursor={{ fill: "#f4ede1" }} contentStyle={{ borderRadius: 8, border: "1px solid #eadcc8", fontSize: 12 }} />
        <Bar dataKey="jumlah" name="Temuan" fill="#6b8e5a" radius={[0, 6, 6, 0]} maxBarSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
