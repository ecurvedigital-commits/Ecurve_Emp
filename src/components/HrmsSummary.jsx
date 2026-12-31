const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

const TONES = {
  green: "border-emerald-200 bg-emerald-50 text-emerald-800",
  red: "border-rose-200 bg-rose-50 text-rose-800",
  orange: "border-amber-200 bg-amber-50 text-amber-800",
  purple: "border-violet-200 bg-violet-50 text-violet-800",
  blue: "border-sky-200 bg-sky-50 text-sky-800",
};

const Stat = ({ label, value, note, tone }) => (
  <div className={`rounded-2xl border p-4 ${TONES[tone]}`}>
    <p className="text-[11px] font-bold uppercase">{label}</p>
    <p className="mt-1 text-2xl font-black">{value}</p>
    {note && <p className="mt-1 text-[11px] font-medium">{note}</p>}
  </div>
);

const NoSalary = () => (
  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
    Your salary has not been set by the admin yet.
  </p>
);

export const MonthlyHrmsSummary = ({ report }) => {
  const { summary = {}, salary = {} } = report;
  // These roles are not paid by attendance, so no cut is shown for them.
  const hasAttendancePay = !["content_creator", "lead_generator"].includes(
    report.employee?.role,
  );

  return (
    <div className="space-y-4">
      <div>
        <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
          My Attendance
        </h4>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat tone="green" label="Full day" value={summary.present ?? 0} note={`${summary.workingDays ?? 0} working days`} />
          <Stat tone="red" label="Absent" value={summary.absent ?? 0} />
          <Stat tone="blue" label="Short leave" value={summary.shortLeave ?? 0} note="7 to 9 hours" />
          <Stat tone="orange" label="Half day" value={summary.halfDay ?? 0} note="5 to 7 hours" />
          <Stat tone="purple" label="Leave" value={summary.leaves ?? 0} note={`${summary.paidCasualLeaveDays ?? 0} paid casual`} />
        </div>
      </div>

      {hasAttendancePay && (
        <div>
          <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
            My Salary
          </h4>
          {salary.base ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <Stat tone="blue" label="Monthly salary" value={money(salary.base)} note={`${money(salary.perDayRate)} per day`} />
                <Stat
                  tone="red"
                  label="Deduction"
                  value={money(salary.deduction)}
                  note={
                    salary.sundayDeduction
                      ? `Includes ${money(salary.sundayDeduction)} Sunday deduction`
                      : "No Sunday deduction"
                  }
                />
                <Stat tone="green" label="Payable salary" value={money(salary.totalEarnedSalary)} note={`${salary.payableDays ?? 0} payable days`} />
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Estimate based on your attendance. For the current month it can
                change until the month ends.
              </p>
            </>
          ) : (
            <NoSalary />
          )}
        </div>
      )}
    </div>
  );
};

export const YearlyHrmsSummary = ({ report }) => {
  const now = new Date();
  const currentKey = now.getFullYear() * 12 + now.getMonth();
  // Months that have not started, or have nothing recorded, are not listed.
  const months = (report.months || []).filter((month) => {
    const key = Number(report.year) * 12 + month.monthIndex;
    return (
      key === currentKey ||
      (key < currentKey &&
        (month.attendanceRecords?.length > 0 || month.leaves > 0))
    );
  });
  const hasSalary = Boolean(report.employee?.baseSalary);
  const total = (field) =>
    months.reduce((sum, month) => sum + (month[field] || 0), 0);

  if (!months.length) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
        No attendance recorded in {report.year}.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {!hasSalary && <NoSalary />}
      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
            <tr>
              {["Month", "Full day", "Absent", "Short leave", "Half day", "Leave", "Deduction", "Payable salary"].map(
                (heading) => (
                  <th key={heading} className="px-4 py-3 font-bold">
                    {heading}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {months.map((month) => (
              <tr key={month.month}>
                <td className="px-4 py-3 font-bold">{month.month}</td>
                <td className="px-4 py-3 text-emerald-700">{month.present}</td>
                <td className="px-4 py-3 text-rose-700">{month.absent}</td>
                <td className="px-4 py-3">{month.shortLeave}</td>
                <td className="px-4 py-3">{month.halfDay}</td>
                <td className="px-4 py-3">{month.leaves}</td>
                <td className="px-4 py-3">{hasSalary ? money(month.deduction) : "—"}</td>
                <td className="px-4 py-3 font-bold">{hasSalary ? money(month.earnedSalary) : "—"}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-slate-200 bg-slate-50 font-black text-slate-900">
            <tr>
              <td className="px-4 py-3">Total</td>
              <td className="px-4 py-3">{total("present")}</td>
              <td className="px-4 py-3">{total("absent")}</td>
              <td className="px-4 py-3">{total("shortLeave")}</td>
              <td className="px-4 py-3">{total("halfDay")}</td>
              <td className="px-4 py-3">{total("leaves")}</td>
              <td className="px-4 py-3">{hasSalary ? money(total("deduction")) : "—"}</td>
              <td className="px-4 py-3">{hasSalary ? money(total("earnedSalary")) : "—"}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
