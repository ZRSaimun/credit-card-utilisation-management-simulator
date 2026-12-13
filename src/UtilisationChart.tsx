import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function UtilisationChart({ data }: { data: Array<{ name: string; utilisation: number }> }) {
  return <ResponsiveContainer width="100%" height={300}>
    <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 42 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="#e6edef" vertical={false}/>
      <XAxis dataKey="name" angle={-35} textAnchor="end" interval={0} height={65} tick={{fontSize:11}}/>
      <YAxis unit="%" tick={{fontSize:11}}/>
      <Tooltip formatter={(value)=>[`${value}%`, "Utilisation"]}/>
      <ReferenceLine y={50} stroke="#b45309" strokeDasharray="5 4" label="50% target" />
      <Bar dataKey="utilisation" radius={[6,6,0,0]}>{data.map(item => <Cell key={item.name} fill={item.utilisation > 50 ? '#c43d3d' : item.utilisation >= 40 ? '#ad700b' : '#16815d'} />)}</Bar>
    </BarChart>
  </ResponsiveContainer>;
}
