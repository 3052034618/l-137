export interface Store {
  id: string;
  name: string;
  address: string;
  area: number;
  rooms: number;
  openDate: string;
  manager: string;
  phone: string;
  baseline: {
    electricity: number;
    water: number;
    gas: number;
    year: number;
  };
  createdAt: string;
}

export interface EnergyRecord {
  id: string;
  storeId: string;
  year: number;
  month: number;
  electricity: number;
  water: number;
  gas: number;
  billImages: BillImage[];
  isAbnormal: boolean;
  abnormalReason?: string;
  remark: string;
  createdAt: string;
}

export interface BillImage {
  id: string;
  fileName: string;
  data: string;
  uploadedAt: string;
}

export type TaskType = 'air-conditioner' | 'lighting' | 'water' | 'other';
export type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'overdue';

export interface Task {
  id: string;
  storeId: string;
  type: TaskType;
  name: string;
  description: string;
  assignee: string;
  assigneePhone: string;
  startDate: string;
  endDate: string;
  status: TaskStatus;
  progress: number;
  beforeEnergy: number | null;
  afterEnergy: number | null;
  cost: number;
  remark: string;
  createdAt: string;
}

export interface AppData {
  stores: Store[];
  energyRecords: EnergyRecord[];
  tasks: Task[];
  reports: any[];
}

export interface DataContextType {
  data: AppData;
  setData: (data: AppData) => void;
  addStore: (store: Store) => void;
  updateStore: (store: Store) => void;
  deleteStore: (id: string) => void;
  addEnergyRecord: (record: EnergyRecord) => void;
  updateEnergyRecord: (record: EnergyRecord) => void;
  addTask: (task: Task) => void;
  updateTask: (task: Task) => void;
  deleteTask: (id: string) => void;
}
