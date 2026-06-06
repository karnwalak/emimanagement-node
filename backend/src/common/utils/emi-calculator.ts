export interface EmiScheduleEntry {
  emiNumber: number;
  dueDate: Date;
  amount: number;
  principal: number;
  interest: number;
  outstandingBalance: number;
  status: 'pending' | 'paid' | 'overdue' | 'partially_paid';
}

export function calculateEmi(principal: number, annualRate: number, tenureMonths: number): number {
  if (annualRate === 0) return parseFloat((principal / tenureMonths).toFixed(2));
  const r = annualRate / 12 / 100;
  const emi = (principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1);
  return parseFloat(emi.toFixed(2));
}

export function calculateTenure(principal: number, annualRate: number, emiAmount: number): number | null {
  if (annualRate === 0) {
    return Math.ceil(principal / emiAmount);
  }
  const r = annualRate / 12 / 100;
  const monthlyInterest = principal * r;
  if (emiAmount <= monthlyInterest) return null;
  const tenure = Math.log(emiAmount / (emiAmount - monthlyInterest)) / Math.log(1 + r);
  return Math.ceil(tenure);
}

export function generateEmiSchedule(
  principal: number,
  annualRate: number,
  tenureMonths: number,
  emiAmount: number,
  startDate: Date,
): EmiScheduleEntry[] {
  const schedule: EmiScheduleEntry[] = [];
  let outstandingBalance = principal;
  const r = annualRate / 12 / 100;

  for (let i = 1; i <= tenureMonths; i++) {
    const dueDate = new Date(startDate);
    dueDate.setMonth(dueDate.getMonth() + i);

    const interestComponent = parseFloat((outstandingBalance * r).toFixed(2));
    let principalComponent: number;
    let actualEmi: number;

    if (i === tenureMonths) {
      principalComponent = parseFloat(outstandingBalance.toFixed(2));
      actualEmi = parseFloat((principalComponent + interestComponent).toFixed(2));
    } else {
      principalComponent = parseFloat((emiAmount - interestComponent).toFixed(2));
      actualEmi = emiAmount;
    }

    outstandingBalance = parseFloat(Math.max(0, outstandingBalance - principalComponent).toFixed(2));

    schedule.push({
      emiNumber: i,
      dueDate,
      amount: actualEmi,
      principal: principalComponent,
      interest: interestComponent,
      outstandingBalance,
      status: 'pending',
    });
  }

  return schedule;
}

export function calculateLoanEndDate(startDate: Date, tenureMonths: number): Date {
  const endDate = new Date(startDate);
  endDate.setMonth(endDate.getMonth() + tenureMonths);
  return endDate;
}
