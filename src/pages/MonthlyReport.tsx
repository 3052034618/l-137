import React, { useState, useMemo } from 'react';
import {
  Card,
  Select,
  Button,
  Table,
  Row,
  Col,
  Statistic,
  Tag,
  Space,
  Tabs,
  message,
  Divider,
  List,
  Progress,
} from 'antd';
import {
  DownloadOutlined,
  TrophyOutlined,
  ArrowDownOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import { useData } from '../context/DataContext';
import {
  getGroupMonthlyTotal,
  getStoreMonthlyTotal,
  getGroupYearlyTotal,
  getStoreYearlyTotal,
  getStoreRanking,
  formatNumber,
  calculateTotalCO2,
} from '../utils';

const { Option } = Select;
const { TabPane } = Tabs;

const MonthlyReport: React.FC = () => {
  const { data } = useData();
  const { stores, energyRecords, tasks } = data;

  const [selectedYear, setSelectedYear] = useState(2025);
  const [selectedMonth, setSelectedMonth] = useState(6);
  const [activeTab, setActiveTab] = useState('group');
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(
    stores.length > 0 ? stores[0].id : null
  );

  const currentDate = dayjs();

  const monthlyTotal = useMemo(
    () => getGroupMonthlyTotal(energyRecords, selectedYear, selectedMonth),
    [energyRecords, selectedYear, selectedMonth]
  );

  const lastMonthTotal = useMemo(() => {
    const lastMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
    const lastYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
    return getGroupMonthlyTotal(energyRecords, lastYear, lastMonth);
  }, [energyRecords, selectedYear, selectedMonth]);

  const sameMonthLastYearTotal = useMemo(
    () => getGroupMonthlyTotal(energyRecords, selectedYear - 1, selectedMonth),
    [energyRecords, selectedYear, selectedMonth]
  );

  const yearlyTotal = useMemo(
    () => getGroupYearlyTotal(energyRecords, selectedYear),
    [energyRecords, selectedYear]
  );

  const lastYearTotal = useMemo(
    () => getGroupYearlyTotal(energyRecords, selectedYear - 1),
    [energyRecords, selectedYear]
  );

  const ranking = useMemo(
    () => getStoreRanking(stores, energyRecords, selectedYear),
    [stores, energyRecords, selectedYear]
  );

  const storeMonthlyData = useMemo(() => {
    return stores.map((store) => {
      const current = getStoreMonthlyTotal(energyRecords, store.id, selectedYear, selectedMonth);
      const lastYear = getStoreMonthlyTotal(energyRecords, store.id, selectedYear - 1, selectedMonth);
      const yearly = getStoreYearlyTotal(energyRecords, store.id, selectedYear);
      return {
        store,
        current,
        lastYear,
        yearly,
        perAreaCO2: store.area > 0 ? yearly.co2 / store.area : 0,
        reductionRate: lastYear.co2 > 0 ? ((lastYear.co2 - current.co2) / lastYear.co2) * 100 : 0,
      };
    }).sort((a, b) => b.reductionRate - a.reductionRate);
  }, [stores, energyRecords, selectedYear, selectedMonth]);

  const selectedStoreData = useMemo(() => {
    if (!selectedStoreId) return null;
    const store = stores.find((s) => s.id === selectedStoreId);
    if (!store) return null;

    const monthlyRecords: { month: string; electricity: number; water: number; gas: number; co2: number }[] = [];
    for (let i = 1; i <= 12; i++) {
      const total = getStoreMonthlyTotal(energyRecords, store.id, selectedYear, i);
      if (total.electricity > 0) {
        monthlyRecords.push({
          month: `${i}月`,
          electricity: total.electricity,
          water: total.water,
          gas: total.gas,
          co2: total.co2,
        });
      }
    }

    const currentMonth = getStoreMonthlyTotal(energyRecords, store.id, selectedYear, selectedMonth);
    const lastYearMonth = getStoreMonthlyTotal(energyRecords, store.id, selectedYear - 1, selectedMonth);
    const yearly = getStoreYearlyTotal(energyRecords, store.id, selectedYear);

    const storeTasks = tasks.filter((t) => t.storeId === store.id);

    return {
      store,
      monthlyRecords,
      currentMonth,
      lastYearMonth,
      yearly,
      storeTasks,
      perAreaCO2: store.area > 0 ? yearly.co2 / store.area : 0,
    };
  }, [selectedStoreId, stores, energyRecords, tasks, selectedYear, selectedMonth]);

  const getStoreRankingChartOption = () => {
    const topStores = [...storeMonthlyData].slice(0, 10).reverse();
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: any) => {
          const data = params[0];
          const storeData = storeMonthlyData.find(
            (d) => d.store.name === data.name
          );
          return `${data.name}<br/>
            单位面积排放: ${formatNumber(Math.round(storeData?.perAreaCO2 || 0))} kgCO₂/㎡<br/>
            减排率: ${storeData?.reductionRate.toFixed(1)}%`;
        },
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true,
      },
      xAxis: {
        type: 'value',
        name: 'kgCO₂/㎡·年',
      },
      yAxis: {
        type: 'category',
        data: topStores.map((d) => d.store.name),
      },
      series: [
        {
          type: 'bar',
          data: topStores.map((d) => Math.round(d.perAreaCO2)),
          itemStyle: {
            color: (params: any) => {
              const colors = ['#52c41a', '#73d13d', '#95de64', '#b7eb8f', '#d9f7be'];
              return colors[params.dataIndex % colors.length];
            },
            borderRadius: [0, 4, 4, 0],
          },
          label: {
            show: true,
            position: 'right',
            formatter: '{c}',
          },
        },
      ],
    };
  };

  const getStoreMonthlyChartOption = () => {
    if (!selectedStoreData) return {};
    return {
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        data: ['用电', '用水', '用气'],
        top: 0,
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: selectedStoreData.monthlyRecords.map((r) => r.month),
      },
      yAxis: [
        {
          type: 'value',
          name: '电/气',
        },
        {
          type: 'value',
          name: '水',
        },
      ],
      series: [
        {
          name: '用电(kWh)',
          type: 'bar',
          data: selectedStoreData.monthlyRecords.map((r) => r.electricity),
          itemStyle: { color: '#1890ff' },
        },
        {
          name: '用气(m³)',
          type: 'bar',
          data: selectedStoreData.monthlyRecords.map((r) => r.gas),
          itemStyle: { color: '#fa8c16' },
        },
        {
          name: '用水(吨)',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          data: selectedStoreData.monthlyRecords.map((r) => r.water),
          itemStyle: { color: '#13c2c2' },
        },
      ],
    };
  };

  const getGroupTrendChartOption = () => {
    const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
    const currentData: number[] = [];
    const lastData: number[] = [];

    for (let i = 1; i <= 12; i++) {
      const current = getGroupMonthlyTotal(energyRecords, selectedYear, i);
      const last = getGroupMonthlyTotal(energyRecords, selectedYear - 1, i);
      currentData.push(Math.round(current.co2));
      lastData.push(Math.round(last.co2));
    }

    return {
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        data: [`${selectedYear}年`, `${selectedYear - 1}年`],
        top: 0,
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '12%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: months,
      },
      yAxis: {
        type: 'value',
        name: 'kgCO₂',
      },
      series: [
        {
          name: `${selectedYear}年`,
          type: 'line',
          smooth: true,
          data: currentData,
          lineStyle: { width: 3 },
          itemStyle: { color: '#52c41a' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(82, 196, 26, 0.3)' },
                { offset: 1, color: 'rgba(82, 196, 26, 0.05)' },
              ],
            },
          },
        },
        {
          name: `${selectedYear - 1}年`,
          type: 'line',
          smooth: true,
          data: lastData,
          lineStyle: { width: 2, type: 'dashed' },
          itemStyle: { color: '#8c8c8c' },
        },
      ],
    };
  };

  const handleExportReport = async (type: 'group' | 'store') => {
    if (!window.electronAPI?.exportReport) {
      message.info('请在桌面应用中使用导出功能');
      return;
    }

    let content = '';
    let fileName = '';

    if (type === 'group') {
      fileName = `集团月度报告_${selectedYear}年${selectedMonth}月.csv`;
      content = `集团碳中和月度报告\n`;
      content += `报告期间: ${selectedYear}年${selectedMonth}月\n\n`;
      content += `一、集团总览\n`;
      content += `月度总用电量,${formatNumber(monthlyTotal.electricity)},kWh\n`;
      content += `月度总用水量,${formatNumber(monthlyTotal.water)},吨\n`;
      content += `月度总用气量,${formatNumber(monthlyTotal.gas)},m³\n`;
      content += `月度总碳排放量,${formatNumber(Math.round(monthlyTotal.co2))},kgCO₂\n`;
      content += `同比变化,${sameMonthLastYearTotal.co2 > 0 ? ((monthlyTotal.co2 - sameMonthLastYearTotal.co2) / sameMonthLastYearTotal.co2 * 100).toFixed(1) : '-'}%,\n\n`;
      content += `二、门店排名（按减排率）\n`;
      content += `排名,门店名称,本月碳排放(kgCO₂),同比减排率,年度单位面积排放(kgCO₂/㎡)\n`;
      storeMonthlyData.forEach((item, index) => {
        content += `${index + 1},${item.store.name},${formatNumber(Math.round(item.current.co2))},${item.reductionRate.toFixed(1)}%,${formatNumber(Math.round(item.perAreaCO2))}\n`;
      });
    } else {
      if (!selectedStoreData) return;
      const store = selectedStoreData.store;
      fileName = `${store.name}_月度报告_${selectedYear}年${selectedMonth}月.csv`;
      content = `${store.name} 碳中和月度报告\n`;
      content += `报告期间: ${selectedYear}年${selectedMonth}月\n\n`;
      content += `一、门店信息\n`;
      content += `门店名称,${store.name}\n`;
      content += `门店地址,${store.address}\n`;
      content += `建筑面积,${store.area},㎡\n`;
      content += `客房数量,${store.rooms},间\n\n`;
      content += `二、能耗数据\n`;
      content += `指标,本月,去年同期,同比\n`;
      content += `用电量(kWh),${formatNumber(selectedStoreData.currentMonth.electricity)},${formatNumber(selectedStoreData.lastYearMonth.electricity)},${selectedStoreData.lastYearMonth.electricity > 0 ? (((selectedStoreData.currentMonth.electricity - selectedStoreData.lastYearMonth.electricity) / selectedStoreData.lastYearMonth.electricity) * 100).toFixed(1) + '%' : '-'}\n`;
      content += `用水量(吨),${formatNumber(selectedStoreData.currentMonth.water)},${formatNumber(selectedStoreData.lastYearMonth.water)},${selectedStoreData.lastYearMonth.water > 0 ? (((selectedStoreData.currentMonth.water - selectedStoreData.lastYearMonth.water) / selectedStoreData.lastYearMonth.water) * 100).toFixed(1) + '%' : '-'}\n`;
      content += `用气量(m³),${formatNumber(selectedStoreData.currentMonth.gas)},${formatNumber(selectedStoreData.lastYearMonth.gas)},${selectedStoreData.lastYearMonth.gas > 0 ? (((selectedStoreData.currentMonth.gas - selectedStoreData.lastYearMonth.gas) / selectedStoreData.lastYearMonth.gas) * 100).toFixed(1) + '%' : '-'}\n`;
      content += `碳排放量(kgCO₂),${formatNumber(Math.round(selectedStoreData.currentMonth.co2))},${formatNumber(Math.round(selectedStoreData.lastYearMonth.co2))},${selectedStoreData.lastYearMonth.co2 > 0 ? (((selectedStoreData.currentMonth.co2 - selectedStoreData.lastYearMonth.co2) / selectedStoreData.lastYearMonth.co2) * 100).toFixed(1) + '%' : '-'}\n\n`;
      content += `三、改造任务\n`;
      content += `任务名称,类型,状态,进度,责任人\n`;
      selectedStoreData.storeTasks.forEach((task) => {
        content += `${task.name},${task.type},${task.status},${task.progress}%,${task.assignee}\n`;
      });
    }

    const result = await window.electronAPI.exportReport({ fileName, content });
    if (result.success) {
      message.success('报告导出成功');
    }
  };

  const rankingColumns = [
    {
      title: '排名',
      key: 'rank',
      width: 60,
      render: (_: any, __: any, index: number) => {
        const rankNum = index + 1;
        if (rankNum <= 3) {
          return (
            <span
              style={{
                display: 'inline-block',
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: rankNum === 1 ? '#ffd700' : rankNum === 2 ? '#c0c0c0' : '#cd7f32',
                color: 'white',
                textAlign: 'center',
                lineHeight: '24px',
                fontWeight: 'bold',
                fontSize: 12,
              }}
            >
              {rankNum}
            </span>
          );
        }
        return <span style={{ color: '#00000073' }}>{rankNum}</span>;
      },
    },
    {
      title: '门店名称',
      dataIndex: ['store', 'name'],
      key: 'name',
      render: (text: string, record: any) => (
        <a onClick={() => {
          setSelectedStoreId(record.store.id);
          setActiveTab('store');
        }}>{text}</a>
      ),
    },
    {
      title: `本月碳排放`,
      key: 'co2',
      render: (_: any, record: any) => (
        <span>{formatNumber(Math.round(record.current.co2))} kgCO₂</span>
      ),
    },
    {
      title: '同比减排率',
      key: 'reductionRate',
      render: (_: any, record: any) => {
        const rate = record.reductionRate;
        if (rate > 0) {
          return <Tag color="green">↓ {rate.toFixed(1)}%</Tag>;
        } else if (rate < 0) {
          return <Tag color="red">↑ {Math.abs(rate).toFixed(1)}%</Tag>;
        }
        return <Tag>-</Tag>;
      },
      sorter: (a: any, b: any) => a.reductionRate - b.reductionRate,
    },
    {
      title: '单位面积年排放',
      key: 'perAreaCO2',
      render: (_: any, record: any) => (
        <span>{formatNumber(Math.round(record.perAreaCO2))} kgCO₂/㎡</span>
      ),
      sorter: (a: any, b: any) => a.perAreaCO2 - b.perAreaCO2,
    },
  ];

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <div className="table-toolbar">
          <span style={{ fontWeight: 500 }}>报告月份：</span>
          <Select value={selectedYear} onChange={setSelectedYear} style={{ width: 120 }}>
            {[2024, 2025, 2026].map((year) => (
              <Option key={year} value={year}>
                {year}年
              </Option>
            ))}
          </Select>
          <Select value={selectedMonth} onChange={setSelectedMonth} style={{ width: 100 }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((month) => (
              <Option key={month} value={month}>
                {month}月
              </Option>
            ))}
          </Select>
          <Space style={{ marginLeft: 'auto' }}>
            {activeTab === 'group' ? (
              <Button type="primary" icon={<DownloadOutlined />} onClick={() => handleExportReport('group')}>
                导出集团报告
              </Button>
            ) : (
              <Button type="primary" icon={<DownloadOutlined />} onClick={() => handleExportReport('store')}>
                导出单店报告
              </Button>
            )}
          </Space>
        </div>
      </Card>

      <Card>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="集团汇总" key="group">
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={6}>
                <div className="stat-card">
                  <div className="stat-card-title">
                    <FileTextOutlined style={{ marginRight: 4 }} />
                    本月总排放
                  </div>
                  <div className="stat-card-value">
                    {formatNumber(Math.round(monthlyTotal.co2))}
                    <span className="stat-card-unit">kgCO₂</span>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12 }}>
                    {sameMonthLastYearTotal.co2 > 0 && monthlyTotal.co2 < sameMonthLastYearTotal.co2 ? (
                      <Tag color="green" icon={<ArrowDownOutlined />}>
                        同比下降 {((sameMonthLastYearTotal.co2 - monthlyTotal.co2) / sameMonthLastYearTotal.co2 * 100).toFixed(1)}%
                      </Tag>
                    ) : (
                      <Tag color="red">同比上升</Tag>
                    )}
                  </div>
                </div>
              </Col>
              <Col span={6}>
                <div className="stat-card">
                  <div className="stat-card-title">
                    <TrophyOutlined style={{ marginRight: 4 }} />
                    年度累计排放
                  </div>
                  <div className="stat-card-value">
                    {formatNumber(Math.round(yearlyTotal.co2))}
                    <span className="stat-card-unit">kgCO₂</span>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12, color: '#00000073' }}>
                    {selectedYear}年度
                  </div>
                </div>
              </Col>
              <Col span={6}>
                <div className="stat-card">
                  <div className="stat-card-title">参与门店</div>
                  <div className="stat-card-value">
                    {stores.length}
                    <span className="stat-card-unit">家</span>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12, color: '#00000073' }}>
                    覆盖 {stores.reduce((sum, s) => sum + s.rooms, 0)} 间客房
                  </div>
                </div>
              </Col>
              <Col span={6}>
                <div className="stat-card">
                  <div className="stat-card-title">在执行改造</div>
                  <div className="stat-card-value">
                    {tasks.filter((t) => t.status === 'in-progress').length}
                    <span className="stat-card-unit">项</span>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12 }}>
                    <Tag color="green">
                      已完成 {tasks.filter((t) => t.status === 'completed').length} 项
                    </Tag>
                  </div>
                </div>
              </Col>
            </Row>

            <Card title="集团碳排放趋势" size="small" style={{ marginBottom: 16 }}>
              <ReactECharts option={getGroupTrendChartOption()} style={{ height: 300 }} />
            </Card>

            <Row gutter={16}>
              <Col span={12}>
                <Card title="门店节能排名" size="small" extra={<Tag color="blue">单位面积排放</Tag>}>
                  <ReactECharts option={getStoreRankingChartOption()} style={{ height: 350 }} />
                </Card>
              </Col>
              <Col span={12}>
                <Card title="本月能耗明细" size="small">
                  <Row gutter={16} style={{ marginBottom: 16 }}>
                    <Col span={8}>
                      <Statistic title="用电" value={formatNumber(monthlyTotal.electricity)} suffix="kWh" />
                    </Col>
                    <Col span={8}>
                      <Statistic title="用水" value={formatNumber(monthlyTotal.water)} suffix="吨" />
                    </Col>
                    <Col span={8}>
                      <Statistic title="用气" value={formatNumber(monthlyTotal.gas)} suffix="m³" />
                    </Col>
                  </Row>
                  <Divider style={{ margin: '8px 0' }} />
                  <div style={{ marginBottom: 8, fontWeight: 500 }}>碳排放构成</div>
                  <List size="small">
                    <List.Item>
                      <span>用电排放</span>
                      <span>
                        {formatNumber(Math.round(monthlyTotal.electricity * 0.5839))} kgCO₂ (
                        {monthlyTotal.co2 > 0
                          ? ((monthlyTotal.electricity * 0.5839 / monthlyTotal.co2) * 100).toFixed(1)
                          : 0}
                        %)
                      </span>
                    </List.Item>
                    <List.Item>
                      <span>用气排放</span>
                      <span>
                        {formatNumber(Math.round(monthlyTotal.gas * 2.1622))} kgCO₂ (
                        {monthlyTotal.co2 > 0
                          ? ((monthlyTotal.gas * 2.1622 / monthlyTotal.co2) * 100).toFixed(1)
                          : 0}
                        %)
                      </span>
                    </List.Item>
                    <List.Item>
                      <span>用水排放</span>
                      <span>
                        {formatNumber(Math.round(monthlyTotal.water * 0.91))} kgCO₂ (
                        {monthlyTotal.co2 > 0
                          ? ((monthlyTotal.water * 0.91 / monthlyTotal.co2) * 100).toFixed(1)
                          : 0}
                        %)
                      </span>
                    </List.Item>
                  </List>
                </Card>
              </Col>
            </Row>

            <Card title="门店减排排名表" style={{ marginTop: 16 }} size="small">
              <Table
                columns={rankingColumns}
                dataSource={storeMonthlyData}
                rowKey={(record) => record.store.id}
                pagination={false}
                size="small"
              />
            </Card>
          </TabPane>

          <TabPane tab="单店报告" key="store">
            {selectedStoreData && (
              <div>
                <div style={{ marginBottom: 16 }}>
                  <Select
                    value={selectedStoreId}
                    onChange={(val) => setSelectedStoreId(val)}
                    style={{ width: 240 }}
                  >
                    {stores.map((store) => (
                      <Option key={store.id} value={store.id}>
                        {store.name}
                      </Option>
                    ))}
                  </Select>
                </div>

                <Card title="门店信息" size="small" style={{ marginBottom: 16 }}>
                  <Row gutter={16}>
                    <Col span={6}>
                      <Statistic title="门店名称" value={selectedStoreData.store.name} />
                    </Col>
                    <Col span={6}>
                      <Statistic title="建筑面积" value={selectedStoreData.store.area} suffix="㎡" />
                    </Col>
                    <Col span={6}>
                      <Statistic title="客房数量" value={selectedStoreData.store.rooms} suffix="间" />
                    </Col>
                    <Col span={6}>
                      <Statistic title="店长" value={selectedStoreData.store.manager} />
                    </Col>
                  </Row>
                </Card>

                <Row gutter={16} style={{ marginBottom: 16 }}>
                  <Col span={6}>
                    <div className="stat-card">
                      <div className="stat-card-title">本月碳排放</div>
                      <div className="stat-card-value">
                        {formatNumber(Math.round(selectedStoreData.currentMonth.co2))}
                        <span className="stat-card-unit">kgCO₂</span>
                      </div>
                      <div style={{ marginTop: 8 }}>
                        {selectedStoreData.lastYearMonth.co2 > 0 &&
                        selectedStoreData.currentMonth.co2 < selectedStoreData.lastYearMonth.co2 ? (
                          <Tag color="green">
                            同比下降
                            {(
                              ((selectedStoreData.lastYearMonth.co2 - selectedStoreData.currentMonth.co2) /
                                selectedStoreData.lastYearMonth.co2) *
                              100
                            ).toFixed(1)}
                            %
                          </Tag>
                        ) : (
                          <Tag color="red">同比上升</Tag>
                        )}
                      </div>
                    </div>
                  </Col>
                  <Col span={6}>
                    <div className="stat-card">
                      <div className="stat-card-title">年度累计排放</div>
                      <div className="stat-card-value">
                        {formatNumber(Math.round(selectedStoreData.yearly.co2))}
                        <span className="stat-card-unit">kgCO₂</span>
                      </div>
                    </div>
                  </Col>
                  <Col span={6}>
                    <div className="stat-card">
                      <div className="stat-card-title">单位面积年排放</div>
                      <div className="stat-card-value">
                        {formatNumber(Math.round(selectedStoreData.perAreaCO2))}
                        <span className="stat-card-unit">kgCO₂/㎡</span>
                      </div>
                    </div>
                  </Col>
                  <Col span={6}>
                    <div className="stat-card">
                      <div className="stat-card-title">集团排名</div>
                      <div className="stat-card-value">
                        第{ranking.findIndex((r) => r.store.id === selectedStoreId) + 1}
                        <span className="stat-card-unit">名</span>
                      </div>
                      <div style={{ marginTop: 8, fontSize: 12, color: '#00000073' }}>
                        共 {stores.length} 家门店
                      </div>
                    </div>
                  </Col>
                </Row>

                <Card title="月度能耗趋势" size="small" style={{ marginBottom: 16 }}>
                  <ReactECharts option={getStoreMonthlyChartOption()} style={{ height: 280 }} />
                </Card>

                <Row gutter={16}>
                  <Col span={12}>
                    <Card title="本月能耗明细" size="small">
                      <List size="small">
                        <List.Item>
                          <span>用电量</span>
                          <span style={{ fontWeight: 500 }}>
                            {formatNumber(selectedStoreData.currentMonth.electricity)} kWh
                          </span>
                        </List.Item>
                        <List.Item>
                          <span>用水量</span>
                          <span style={{ fontWeight: 500 }}>
                            {formatNumber(selectedStoreData.currentMonth.water)} 吨
                          </span>
                        </List.Item>
                        <List.Item>
                          <span>用气量</span>
                          <span style={{ fontWeight: 500 }}>
                            {formatNumber(selectedStoreData.currentMonth.gas)} m³
                          </span>
                        </List.Item>
                        <List.Item>
                          <span>碳排放量</span>
                          <span style={{ fontWeight: 500, color: '#52c41a' }}>
                            {formatNumber(Math.round(selectedStoreData.currentMonth.co2))} kgCO₂
                          </span>
                        </List.Item>
                      </List>
                    </Card>
                  </Col>
                  <Col span={12}>
                    <Card title="同比对比" size="small">
                      <List size="small">
                        <List.Item>
                          <span>用电</span>
                          <Space>
                            <span style={{ color: '#00000073' }}>
                              {formatNumber(selectedStoreData.lastYearMonth.electricity)} →
                            </span>
                            <span style={{ fontWeight: 500 }}>
                              {formatNumber(selectedStoreData.currentMonth.electricity)} kWh
                            </span>
                            {selectedStoreData.lastYearMonth.electricity > 0 && (
                              <Tag
                                color={
                                  selectedStoreData.currentMonth.electricity <
                                  selectedStoreData.lastYearMonth.electricity
                                    ? 'green'
                                    : 'red'
                                }
                              >
                                {(
                                  ((selectedStoreData.currentMonth.electricity -
                                    selectedStoreData.lastYearMonth.electricity) /
                                    selectedStoreData.lastYearMonth.electricity) *
                                  100
                                ).toFixed(1)}
                                %
                              </Tag>
                            )}
                          </Space>
                        </List.Item>
                        <List.Item>
                          <span>用水</span>
                          <Space>
                            <span style={{ color: '#00000073' }}>
                              {formatNumber(selectedStoreData.lastYearMonth.water)} →
                            </span>
                            <span style={{ fontWeight: 500 }}>
                              {formatNumber(selectedStoreData.currentMonth.water)} 吨
                            </span>
                            {selectedStoreData.lastYearMonth.water > 0 && (
                              <Tag
                                color={
                                  selectedStoreData.currentMonth.water <
                                  selectedStoreData.lastYearMonth.water
                                    ? 'green'
                                    : 'red'
                                }
                              >
                                {(
                                  ((selectedStoreData.currentMonth.water -
                                    selectedStoreData.lastYearMonth.water) /
                                    selectedStoreData.lastYearMonth.water) *
                                  100
                                ).toFixed(1)}
                                %
                              </Tag>
                            )}
                          </Space>
                        </List.Item>
                        <List.Item>
                          <span>用气</span>
                          <Space>
                            <span style={{ color: '#00000073' }}>
                              {formatNumber(selectedStoreData.lastYearMonth.gas)} →
                            </span>
                            <span style={{ fontWeight: 500 }}>
                              {formatNumber(selectedStoreData.currentMonth.gas)} m³
                            </span>
                            {selectedStoreData.lastYearMonth.gas > 0 && (
                              <Tag
                                color={
                                  selectedStoreData.currentMonth.gas <
                                  selectedStoreData.lastYearMonth.gas
                                    ? 'green'
                                    : 'red'
                                }
                              >
                                {(
                                  ((selectedStoreData.currentMonth.gas -
                                    selectedStoreData.lastYearMonth.gas) /
                                    selectedStoreData.lastYearMonth.gas) *
                                  100
                                ).toFixed(1)}
                                %
                              </Tag>
                            )}
                          </Space>
                        </List.Item>
                      </List>
                    </Card>
                  </Col>
                </Row>

                <Card
                  title={`改造任务 (${selectedStoreData.storeTasks.length}项)`}
                  size="small"
                  style={{ marginTop: 16 }}
                >
                  {selectedStoreData.storeTasks.length > 0 ? (
                    <List
                      size="small"
                      dataSource={selectedStoreData.storeTasks}
                      renderItem={(task) => (
                        <List.Item>
                          <List.Item.Meta
                            title={task.name}
                            description={
                              <Space>
                                <Tag>{task.type === 'air-conditioner' ? '空调' : task.type === 'lighting' ? '照明' : task.type === 'water' ? '节水' : '其他'}</Tag>
                                <span style={{ color: '#00000073' }}>责任人: {task.assignee}</span>
                              </Space>
                            }
                          />
                          <div style={{ width: 120 }}>
                            <Progress percent={task.progress} size="small" />
                          </div>
                        </List.Item>
                      )}
                    />
                  ) : (
                    <div style={{ textAlign: 'center', padding: '20px 0', color: '#00000040' }}>
                      暂无改造任务
                    </div>
                  )}
                </Card>
              </div>
            )}
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
};

export default MonthlyReport;
