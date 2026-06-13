const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

const dataPath = path.join(app.getPath('userData'), 'data.json');

function loadData() {
  try {
    if (fs.existsSync(dataPath)) {
      const data = fs.readFileSync(dataPath, 'utf-8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('读取数据失败:', e);
  }
  return getDefaultData();
}

function saveData(data) {
  try {
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (e) {
    console.error('保存数据失败:', e);
    return false;
  }
}

function getDefaultData() {
  return {
    stores: [
      {
        id: 'store-001',
        name: '北京王府井店',
        address: '北京市东城区王府井大街88号',
        area: 12000,
        rooms: 280,
        openDate: '2019-05-01',
        manager: '张三',
        phone: '13800138001',
        baseline: {
          electricity: 150000,
          water: 8000,
          gas: 12000,
          year: 2023,
        },
        createdAt: '2024-01-01',
      },
      {
        id: 'store-002',
        name: '上海外滩店',
        address: '上海市黄浦区中山东一路18号',
        area: 15000,
        rooms: 350,
        openDate: '2020-03-15',
        manager: '李四',
        phone: '13800138002',
        baseline: {
          electricity: 180000,
          water: 10000,
          gas: 15000,
          year: 2023,
        },
        createdAt: '2024-01-01',
      },
      {
        id: 'store-003',
        name: '广州天河店',
        address: '广州市天河区天河路385号',
        area: 10000,
        rooms: 220,
        openDate: '2021-08-20',
        manager: '王五',
        phone: '13800138003',
        baseline: {
          electricity: 120000,
          water: 7000,
          gas: 10000,
          year: 2023,
        },
        createdAt: '2024-01-01',
      },
      {
        id: 'store-004',
        name: '深圳南山店',
        address: '深圳市南山区科技园南路1号',
        area: 13500,
        rooms: 300,
        openDate: '2022-06-10',
        manager: '赵六',
        phone: '13800138004',
        baseline: {
          electricity: 160000,
          water: 9000,
          gas: 13000,
          year: 2023,
        },
        createdAt: '2024-01-01',
      },
      {
        id: 'store-005',
        name: '杭州西湖店',
        address: '杭州市西湖区北山街18号',
        area: 9500,
        rooms: 200,
        openDate: '2023-04-01',
        manager: '钱七',
        phone: '13800138005',
        baseline: {
          electricity: 110000,
          water: 6500,
          gas: 9000,
          year: 2023,
        },
        createdAt: '2024-01-01',
      },
    ],
    energyRecords: generateDefaultEnergyRecords(),
    tasks: generateDefaultTasks(),
    reports: [],
  };
}

function generateDefaultEnergyRecords() {
  const stores = ['store-001', 'store-002', 'store-003', 'store-004', 'store-005'];
  const records = [];
  const months = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const years = [2024, 2025];

  stores.forEach((storeId, storeIdx) => {
    years.forEach((year) => {
      months.forEach((month, monthIdx) => {
        if (year === 2025 && monthIdx > 5) return;
        const baseElectricity = [150000, 180000, 120000, 160000, 110000][storeIdx] / 12;
        const baseWater = [8000, 10000, 7000, 9000, 6500][storeIdx] / 12;
        const baseGas = [12000, 15000, 10000, 13000, 9000][storeIdx] / 12;

        const seasonFactor = monthIdx >= 5 && monthIdx <= 8 ? 1.3 : monthIdx >= 11 || monthIdx <= 1 ? 1.2 : 1;
        const yearFactor = year === 2025 ? 0.92 : 1;

        records.push({
          id: `${storeId}-${year}-${month}`,
          storeId,
          year,
          month: parseInt(month),
          electricity: Math.round(baseElectricity * seasonFactor * yearFactor * (0.95 + Math.random() * 0.1)),
          water: Math.round(baseWater * seasonFactor * yearFactor * (0.95 + Math.random() * 0.1)),
          gas: Math.round(baseGas * seasonFactor * yearFactor * (0.95 + Math.random() * 0.1)),
          billImages: [],
          isAbnormal: false,
          remark: '',
          createdAt: `${year}-${month}-01`,
        });
      });
    });
  });

  return records;
}

function generateDefaultTasks() {
  return [
    {
      id: 'task-001',
      storeId: 'store-001',
      type: 'air-conditioner',
      name: '中央空调变频改造',
      description: '更换10台中央空调主机为变频型号，预计节能20%',
      assignee: '张工',
      assigneePhone: '13900139001',
      startDate: '2025-01-15',
      endDate: '2025-03-30',
      status: 'completed',
      progress: 100,
      beforeEnergy: 12500,
      afterEnergy: 9800,
      cost: 280000,
      remark: '改造完成，节能效果显著',
      createdAt: '2025-01-10',
    },
    {
      id: 'task-002',
      storeId: 'store-001',
      type: 'lighting',
      name: 'LED照明系统升级',
      description: '公共区域及客房照明全部更换为LED灯具',
      assignee: '李工',
      assigneePhone: '13900139002',
      startDate: '2025-02-01',
      endDate: '2025-04-15',
      status: 'completed',
      progress: 100,
      beforeEnergy: 3200,
      afterEnergy: 1800,
      cost: 85000,
      remark: '已完成全部更换',
      createdAt: '2025-01-25',
    },
    {
      id: 'task-003',
      storeId: 'store-002',
      type: 'air-conditioner',
      name: '空调智能控制系统',
      description: '安装智能温控系统，实现客房无人自动断电',
      assignee: '王工',
      assigneePhone: '13900139003',
      startDate: '2025-03-01',
      endDate: '2025-05-30',
      status: 'in-progress',
      progress: 65,
      beforeEnergy: 15000,
      afterEnergy: null,
      cost: 350000,
      remark: '正在进行中，预计下月完工',
      createdAt: '2025-02-20',
    },
    {
      id: 'task-004',
      storeId: 'store-003',
      type: 'lighting',
      name: '走廊智能感应灯',
      description: '走廊安装人体感应LED灯',
      assignee: '赵工',
      assigneePhone: '13900139004',
      startDate: '2025-04-10',
      endDate: '2025-05-20',
      status: 'in-progress',
      progress: 80,
      beforeEnergy: 1500,
      afterEnergy: null,
      cost: 45000,
      remark: '安装进度良好',
      createdAt: '2025-04-01',
    },
    {
      id: 'task-005',
      storeId: 'store-004',
      type: 'water',
      name: '节水器具更换',
      description: '更换所有客房水龙头和马桶为节水型',
      assignee: '钱工',
      assigneePhone: '13900139005',
      startDate: '2025-05-01',
      endDate: '2025-06-15',
      status: 'pending',
      progress: 0,
      beforeEnergy: null,
      afterEnergy: null,
      cost: 120000,
      remark: '待开工',
      createdAt: '2025-04-15',
    },
    {
      id: 'task-006',
      storeId: 'store-002',
      type: 'other',
      name: '屋顶太阳能光伏',
      description: '安装屋顶太阳能发电系统',
      assignee: '孙工',
      assigneePhone: '13900139006',
      startDate: '2025-06-01',
      endDate: '2025-09-30',
      status: 'pending',
      progress: 0,
      beforeEnergy: null,
      afterEnergy: null,
      cost: 1200000,
      remark: '方案审批中',
      createdAt: '2025-05-01',
    },
    {
      id: 'task-007',
      storeId: 'store-005',
      type: 'air-conditioner',
      name: '空调主机更换',
      description: '更换老化空调主机为高效节能型',
      assignee: '周工',
      assigneePhone: '13900139007',
      startDate: '2025-04-01',
      endDate: '2025-05-31',
      status: 'overdue',
      progress: 45,
      beforeEnergy: null,
      afterEnergy: null,
      cost: 420000,
      remark: '设备到货延迟，工期顺延',
      createdAt: '2025-03-15',
    },
  ];
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 768,
    title: '酒店集团碳中和管理系统',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('load-data', () => {
  return loadData();
});

ipcMain.handle('save-data', (_, data) => {
  return saveData(data);
});

ipcMain.handle('select-bill-image', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: '图片文件', extensions: ['png', 'jpg', 'jpeg', 'bmp', 'gif'] }],
  });
  if (!result.canceled && result.filePaths.length > 0) {
    const filePath = result.filePaths[0];
    const imageData = fs.readFileSync(filePath).toString('base64');
    return { success: true, fileName: path.basename(filePath), data: imageData };
  }
  return { success: false };
});

ipcMain.handle('export-report', async (_, { fileName, content }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: fileName,
    filters: [{ name: 'CSV 文件', extensions: ['csv'] }, { name: '文本文件', extensions: ['txt'] }],
  });
  if (!result.canceled && result.filePath) {
    fs.writeFileSync(result.filePath, content, 'utf-8');
    return { success: true, path: result.filePath };
  }
  return { success: false };
});
