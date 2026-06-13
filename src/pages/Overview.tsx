import React from 'react';
import ReactECharts from 'echarts-for-react';
import { Card, List, Tag, Button, Space } from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined, WarningOutlined } from '@ant-design/icons';
import { useData } from '../context/DataContext';
import {
  getGroupYearlyTotal,
  getGroupMonthlyTotal,
  getStoreRanking,
  getOverdueTasks,
  formatNumber,
} from '../utils';

const Overview: React.FC = () => {
  const { data } = useData();
  const { stores, energyRecords, tasks } = data;

  const currentYear = 2025;
  const lastYear = 2024;

  const currentYearTotal = getGroupYearlyTotal(energyRecords, currentYear);
  const lastYearTotal = getGroupYearlyTotal(energyRecords, lastYear);

  const co2Reduction = lastYearTotal.co2 - currentYearTotal.co2;
  const reductionRate = lastYearTotal.co2 > 0 ? (co2Reduction / lastYearTotal.co2) * 100 : 0;

  const ranking = getStoreRanking(stores, energyRecords, currentYear);
  const overdueTasks = getOverdueTasks(tasks);

  const getTrendChartOption = () => {
    const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
    const currentYearData: number[] = [];
    const lastYearData: number[] = [];

    for (let i = 1; i <= 12; i++) {
      const current = getGroupMonthlyTotal(energyRecords, currentYear, i);
      const last = getGroupMonthlyTotal(energyRecords, lastYear, i);
      currentYearData.push(Math.round(current.co2));
      lastYearData.push(Math.round(last.co2));
    }

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          let result = params[0].name + '<br/>';
          params.forEach((item: any) => {
            result += `${item.marker} ${item.seriesName}: ${formatNumber(item.value)} kgCO₂<br/>`;
          });
          return result;
        },
      },
      legend: {
        data: [`${currentYear}年`, `${lastYear}年`],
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
        boundaryGap: false,
        data: months,
      },
      yAxis: {
        type: 'value',
        name: 'kgCO₂',
        nameTextStyle: { fontSize: 12 },
        axisLabel: {
          formatter: (value: number) => {
            if (value >= 1000) return (value / 1000).toFixed(0) + 'k';
            return value;
          },
        },
      },
      series: [
        {
          name: `${currentYear}年`,
          type: 'line',
          smooth: true,
          data: currentYearData,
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
          name: `${lastYear}年`,
          type: 'line',
          smooth: true,
          data: lastYearData,
          lineStyle: { width: 2, type: 'dashed' },
          itemStyle: { color: '#8c8c8c' },
        },
      ],
    };
  };

  const getEnergyStructureOption = () => {
    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} kgCO₂ ({d}%)',
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        top: 'center',
      },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          center: ['60%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 4,
            borderColor: '#fff',
            borderWidth: 2,
          },
          label: { show: false },
          data: [
            { value: Math.round(currentYearTotal.electricity * 0.5839), name: '用电', itemStyle: { color: '#1890ff' } },
            { value: Math.round(currentYearTotal.gas * 2.1622), name: '用气', itemStyle: { color: '#fa8c16' } },
            { value: Math.round(currentYearTotal.water * 0.91), name: '用水', itemStyle: { color: '#13c2c2' } },
          ],
        },
      ],
    };
  };

  const StatCard = ({
    title,
    value,
    unit,
    icon,
    iconBg,
    trend,
    trendValue,
    trendUnit,
  }: {
    title: string;
    value: string;
    unit: string;
    icon: string;
    iconBg: string;
    trend?: 'up' | 'down';
    trendValue?: string;
    trendUnit?: string;
  }) => (
    <div className="stat-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div className="stat-card-title">{title}</div>
          <div className="stat-card-value">
            {value}
            <span className="stat-card-unit">{unit}</span>
          </div>
          {trend && (
            <div style={{ marginTop: 8, fontSize: 12 }}>
              {trend === 'down' ? (
                <Tag color="green" icon={<ArrowDownOutlined />}>
                  {trendValue} {trendUnit || ''}
                </Tag>
              ) : (
                <Tag color="red" icon={<ArrowUpOutlined />}>
                  {trendValue} {trendUnit || ''}
                </Tag>
              )}
              <span style={{ color: '#00000073', marginLeft: 4 }}>同比去年</span>
            </div>
          )}
        </div>
        <div className="stat-card-icon" style={{ background: iconBg, color: 'white' }}>
          {icon}
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div className="overview-grid">
        <StatCard
          title="年度总排放量"
          value={formatNumber(Math.round(currentYearTotal.co2))}
          unit="kgCO₂"
          icon="🌍"
          iconBg="#1890ff"
          trend={co2Reduction > 0 ? 'down' : 'up'}
          trendValue={reductionRate.toFixed(1) + '%'}
        />
        <StatCard
          title="累计减排"
          value={formatNumber(Math.round(Math.abs(co2Reduction)))}
          unit="kgCO₂"
          icon="🍃"
          iconBg="#52c41a"
        />
        <StatCard
          title="门店数量"
          value={stores.length.toString()}
          unit="家"
          icon="🏨"
          iconBg="#722ed1"
        />
        <StatCard
          title="进行中改造"
          value={tasks.filter((t) => t.status === 'in-progress').length.toString()}
          unit="项"
          icon="🔧"
          iconBg="#fa8c16"
        />
      </div>

      <div className="overview-charts">
        <div className="chart-container">
          <div className="chart-title">月度碳排放趋势</div>
          <ReactECharts option={getTrendChartOption()} style={{ height: 320 }} />
        </div>
        <div className="chart-container">
          <div className="chart-title">能源结构占比</div>
          <ReactECharts option={getEnergyStructureOption()} style={{ height: 320 }} />
        </div>
      </div>

      <div className="overview-bottom">
        <div className="chart-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div className="chart-title" style={{ marginBottom: 0 }}>门店节能排名</div>
            <Tag color="blue">{currentYear}年度</Tag>
          </div>
          <div>
            {ranking.slice(0, 5).map((item) => (
              <div key={item.store.id} className="rank-item">
                <div
                  className={`rank-number ${
                    item.rank === 1 ? 'gold' : item.rank === 2 ? 'silver' : item.rank === 3 ? 'bronze' : 'normal'
                  }`}
                >
                  {item.rank}
                </div>
                <div className="rank-store-name">{item.store.name}</div>
                <div className="rank-value">
                  {formatNumber(Math.round(item.perAreaCO2))} kgCO₂/㎡
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div className="chart-title" style={{ marginBottom: 0 }}>
              <WarningOutlined style={{ color: '#ff4d4f', marginRight: 8 }} />
              逾期任务提醒
            </div>
            <Tag color="red">{overdueTasks.length} 项</Tag>
          </div>
          {overdueTasks.length > 0 ? (
            <List
              size="small"
              dataSource={overdueTasks}
              renderItem={(task) => {
                const store = stores.find((s) => s.id === task.storeId);
                return (
                  <List.Item style={{ padding: '12px 0' }}>
                    <List.Item.Meta
                      title={
                        <Space>
                          <span style={{ fontWeight: 500 }}>{task.name}</span>
                          <Tag color="error">已逾期</Tag>
                        </Space>
                      }
                      description={
                        <div>
                          <div style={{ color: '#00000073', fontSize: 12 }}>
                            {store?.name} · 责任人：{task.assignee}
                          </div>
                          <div style={{ color: '#ff4d4f', fontSize: 12, marginTop: 4 }}>
                            截止日期：{task.endDate}
                          </div>
                        </div>
                      }
                    />
                  </List.Item>
                );
              }}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#00000040' }}>
              ✅ 暂无逾期任务
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Overview;
