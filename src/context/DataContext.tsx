import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppData, Store, EnergyRecord, Task, DataContextType } from '../types';
import { mockData } from '../data/mockData';

declare global {
  interface Window {
    electronAPI: {
      loadData: () => Promise<AppData>;
      saveData: (data: AppData) => Promise<boolean>;
      selectBillImage: () => Promise<{ success: boolean; fileName?: string; data?: string }>;
      exportReport: (data: { fileName: string; content: string }) => Promise<{ success: boolean; path?: string }>;
    };
  }
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [data, setDataState] = useState<AppData>({
    stores: [],
    energyRecords: [],
    tasks: [],
    reports: [],
  });

  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (window.electronAPI?.loadData) {
      window.electronAPI.loadData().then((loadedData) => {
        setDataState(loadedData);
        setLoaded(true);
      });
    } else {
      setDataState(mockData);
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (loaded && window.electronAPI?.saveData) {
      window.electronAPI.saveData(data);
    }
  }, [data, loaded]);

  const setData = (newData: AppData) => {
    setDataState(newData);
  };

  const addStore = (store: Store) => {
    setDataState({ ...data, stores: [...data.stores, store] });
  };

  const updateStore = (store: Store) => {
    setDataState({
      ...data,
      stores: data.stores.map((s) => (s.id === store.id ? store : s)),
    });
  };

  const deleteStore = (id: string) => {
    setDataState({
      ...data,
      stores: data.stores.filter((s) => s.id !== id),
      energyRecords: data.energyRecords.filter((r) => r.storeId !== id),
      tasks: data.tasks.filter((t) => t.storeId !== id),
    });
  };

  const addEnergyRecord = (record: EnergyRecord) => {
    setDataState({ ...data, energyRecords: [...data.energyRecords, record] });
  };

  const updateEnergyRecord = (record: EnergyRecord) => {
    setDataState({
      ...data,
      energyRecords: data.energyRecords.map((r) => (r.id === record.id ? record : r)),
    });
  };

  const addTask = (task: Task) => {
    setDataState({ ...data, tasks: [...data.tasks, task] });
  };

  const updateTask = (task: Task) => {
    setDataState({
      ...data,
      tasks: data.tasks.map((t) => (t.id === task.id ? task : t)),
    });
  };

  const deleteTask = (id: string) => {
    setDataState({
      ...data,
      tasks: data.tasks.filter((t) => t.id !== id),
    });
  };

  return (
    <DataContext.Provider
      value={{
        data,
        setData,
        addStore,
        updateStore,
        deleteStore,
        addEnergyRecord,
        updateEnergyRecord,
        addTask,
        updateTask,
        deleteTask,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = (): DataContextType => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
