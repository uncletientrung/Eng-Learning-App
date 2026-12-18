const CountPill = ({ value, color }) => (
    <span
        className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-sm font-black tabular-nums ${
            value > 0 ? `${color} text-[#1e3006] shadow-md` : "bg-white/10 text-white/80"
        }`}
    >
        {value}
    </span>
);

// Cùng kiểu kính mờ với ReviewStatsGrid, đặt trong nền xanh của trang kết quả.
const ReviewTypeTable = ({ rows }) => (
    <section className="mb-8 overflow-hidden rounded-2xl border border-white/10 bg-[#5b6e4e]/90 text-white shadow-xl backdrop-blur-md">
        <h2 className="px-4 pb-3 pt-5 text-lg font-black sm:px-6">Chi tiết theo dạng câu hỏi</h2>
        <table className="w-full border-collapse text-left">
            <thead>
                <tr className="text-xs font-semibold text-white/90">
                    <th className="py-2 pl-4 pr-2 font-semibold sm:pl-6">Dạng câu hỏi</th>
                    <th className="px-1 py-2 text-center font-semibold sm:px-3">Số câu</th>
                    <th className="px-1 py-2 text-center font-semibold sm:px-3">Đúng</th>
                    <th className="py-2 pl-1 pr-4 text-center font-semibold sm:pl-3 sm:pr-6">Sai</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={row.type} className="border-t border-white/15">
                        <td className="py-3 pl-4 pr-2 text-sm font-bold sm:pl-6 sm:text-[15px]">{row.type}</td>
                        <td className="px-1 py-3 text-center font-black tabular-nums sm:px-3">{row.total}</td>
                        <td className="px-1 py-3 text-center sm:px-3">
                            <CountPill value={row.correct} color="bg-emerald-400" />
                        </td>
                        <td className="py-3 pl-1 pr-4 text-center sm:pl-3 sm:pr-6">
                            <CountPill value={row.wrong} color="bg-rose-400" />
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    </section>
);

export default ReviewTypeTable;
