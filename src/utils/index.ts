import { EnergyRecord, Store, Task } from '../types';

export const ELECTRICITY_CO2_FACTOR = 0.5839;
export const GAS_CO2_FACTOR = 2.1622;
export const WATER_CO2_FACTOR = 0.91;

export function calculateTotalCO2(electricity: number, gas: number, water: number): number {
  return electricity * ELECTRICITY_CO2_FACTOR + gas * GAS_CO2_FACTOR + water * WATER_CO2_FACTOR;
}

export function formatNumber(num: number, decimals: number = 0): string {
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function getMonthRecords(records: EnergyRecord[], year: number, month: number): EnergyRecord[] {
  return records.filter((r) => r.year === year && r.month === month);
}

export function getStoreRecords(records: EnergyRecord[], storeId: string): EnergyRecord[] {
  return records.filter((r) => r.storeId === storeId).sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return a.month - b.month;
  });
}

export function getStoreMonthlyTotal(
  records: EnergyRecord[],
  storeId: string,
  year: number,
  month: number
): { electricity: number; water: number; gas: number; co2: number } {
  const record = records.find((r) => r.storeId === storeId && r.year === year && r.month === month);
  if (!record) {
    return { electricity: 0, water: 0, gas: 0, co2: 0 };
  }
  return {
    electricity: record.electricity,
    water: record.water,
    gas: record.gas,
    co2: calculateTotalCO2(record.electricity, record.gas, record.water),
  };
}

export function getGroupMonthlyTotal(
  records: EnergyRecord[],
  year: number,
  month: number
): { electricity: number; water: number; gas: number; co2: number } {
  const monthRecords = getMonthRecords(records, year, month);
  const electricity = monthRecords.reduce((sum, r) => sum + r.electricity, 0);
  const water = monthRecords.reduce((sum, r) => sum + r.water, 0);
  const gas = monthRecords.reduce((sum, r) => sum + r.gas, 0);
  return {
    electricity,
    water,
    gas,
    co2: calculateTotalCO2(electricity, gas, water),
  };
}

export function getStoreYearlyTotal(
  records: EnergyRecord[],
  storeId: string,
  year: number
): { electricity: number; water: number; gas: number; co2: number } {
  const storeRecords = records.filter((r) => r.storeId === storeId && r.year === year);
  const electricity = storeRecords.reduce((sum, r) => sum + r.electricity, 0);
  const water = storeRecords.reduce((sum, r) => sum + r.water, 0);
  const gas = storeRecords.reduce((sum, r) => sum + r.gas, 0);
  return {
    electricity,
    water,
    gas,
    co2: calculateTotalCO2(electricity, gas, water),
  };
}

export function getGroupYearlyTotal(
  records: EnergyRecord[],
  year: number
): { electricity: number; water: number; gas: number; co2: number } {
  const yearRecords = records.filter((r) => r.year === year);
  const electricity = yearRecords.reduce((sum, r) => sum + r.electricity, 0);
  const water = yearRecords.reduce((sum, r) => sum + r.water, 0);
  const gas = yearRecords.reduce((sum, r) => sum + r.gas, 0);
  return {
    electricity,
    water,
    gas,
    co2: calculateTotalCO2(electricity, gas, water),
  };
}

export function getStoreRanking(
  stores: Store[],
  records: EnergyRecord[],
  year: number
): { store: Store; totalCO2: number; perAreaCO2: number; rank: number }[] {
  const rankings = stores.map((store) => {
    const yearly = getStoreYearlyTotal(records, store.id, year);
    return {
      store,
      totalCO2: yearly.co2,
      perAreaCO2: store.area > 0 ? yearly.co2 / store.area : 0,
    };
  });
  rankings.sort((a, b) => a.perAreaCO2 - b.perAreaCO2);
  return rankings.map((item, index) => ({ ...item, rank: index + 1 }));
}

export function getOverdueTasks(tasks: Task[]): Task[] {
  const today = new Date();
  return tasks.filter((task) => {
    if (task.status === 'completed') return false;
    const endDate = new Date(task.endDate);
    return endDate < today;
  });
}

export function getTaskTypeLabel(type: string): string {
  const map: Record<string, string> = {
    'air-conditioner': '空调改造',
    lighting: '照明改造',
    water: '节水改造',
    other: '其他改造',
  };
  return map[type] || type;
}

export function getTaskStatusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: '待开始',
    'in-progress': '进行中',
    completed: '已完成',
    overdue: '已逾期',
  };
  return map[status] || status;
}

export function getTaskStatusColor(status: string): string {
  const map: Record<string, string> = {
    pending: 'default',
    'in-progress': 'processing',
    completed: 'success',
    overdue: 'error',
  };
  return map[status] || 'default';
}

export function detectAbnormal(
  currentRecord: EnergyRecord,
  previousRecords: EnergyRecord[]
): boolean {
  if (previousRecords.length < 2) return false;
  const avgElectricity =
    previousRecords.reduce((sum, r) => sum + r.electricity, 0) / previousRecords.length;
  const deviation = Math.abs(currentRecord.electricity - avgElectricity) / avgElectricity;
  return deviation > 0.3;
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
