import React, { useState } from 'react';
import { Menu } from 'antd';
import {
  DashboardOutlined,
  ShopOutlined,
  ToolOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import Overview from './pages/Overview';
import StoreLedger from './pages/StoreLedger';
import RetrofitTasks from './pages/RetrofitTasks';
import MonthlyReport from './pages/MonthlyReport';

type PageKey = 'overview' | 'stores' | 'tasks' | 'reports';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageKey>('overview');

  const menuItems = [
    { key: 'overview', icon: <DashboardOutlined />, label: '总览' },
    { key: 'stores', icon: <ShopOutlined />, label: '门店台账' },
    { key: 'tasks', icon: <ToolOutlined />, label: '改造任务' },
    { key: 'reports', icon: <FileTextOutlined />, label: '月度报告' },
  ];

  const pageTitles: Record<PageKey, string> = {
    overview: '集团总览',
    stores: '门店台账',
    tasks: '改造任务',
    reports: '月度报告',
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'overview':
        return <Overview />;
      case 'stores':
        return <StoreLedger />;
      case 'tasks':
        return <RetrofitTasks />;
      case 'reports':
        return <MonthlyReport />;
      default:
        return <Overview />;
    }
  };

  return (
    <div className="app-layout">
      <div className="app-sider">
        <div className="app-logo">
          <span style={{ marginRight: 8 }}>🌱</span>
          碳中和管理系统
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[currentPage]}
          onClick={({ key }) => setCurrentPage(key as PageKey)}
          items={menuItems}
          className="app-menu"
          style={{ borderRight: 'none' }}
        />
      </div>
      <div className="app-content">
        <div className="app-header">
          <div className="app-header-title">{pageTitles[currentPage]}</div>
        </div>
        <div className="app-main">{renderPage()}</div>
      </div>
    </div>
  );
};

export default App;
