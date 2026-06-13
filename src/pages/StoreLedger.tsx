import React, { useState } from 'react';
import {
  Layout,
  List,
  Card,
  Button,
  Form,
  Input,
  InputNumber,
  DatePicker,
  Modal,
  Table,
  Tag,
  Space,
  Select,
  Upload,
  message,
  Descriptions,
  Statistic,
  Row,
  Col,
  Popconfirm,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined,
  UploadOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import { useData } from '../context/DataContext';
import {
  Store,
  EnergyRecord,
  BillImage,
} from '../types';
import {
  getStoreRecords,
  calculateTotalCO2,
  formatNumber,
  generateId,
  detectAbnormal,
} from '../utils';

const { Sider, Content } = Layout;
const { Option } = Select;

const StoreLedger: React.FC = () => {
  const {
    data,
    addStore,
    updateStore,
    deleteStore,
    addEnergyRecord,
    updateEnergyRecord,
  } = useData();

  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(
    data.stores.length > 0 ? data.stores[0].id : null
  );
  const [storeModalVisible, setStoreModalVisible] = useState(false);
  const [energyModalVisible, setEnergyModalVisible] = useState(false);
  const [baselineModalVisible, setBaselineModalVisible] = useState(false);
  const [editingStore, setEditingStore] = useState<Store | null>(null);
  const [editingRecord, setEditingRecord] = useState<EnergyRecord | null>(null);
  const [storeForm] = Form.useForm();
  const [energyForm] = Form.useForm();
  const [baselineForm] = Form.useForm();

  const selectedStore = data.stores.find((s) => s.id === selectedStoreId);
  const storeRecords = selectedStore ? getStoreRecords(data.energyRecords, selectedStore.id) : [];

  const handleAddStore = () => {
    setEditingStore(null);
    storeForm.resetFields();
    setStoreModalVisible(true);
  };

  const handleEditStore = (store: Store) => {
    setEditingStore(store);
    storeForm.setFieldsValue({
      ...store,
      openDate: dayjs(store.openDate),
    });
    setStoreModalVisible(true);
  };

  const handleStoreSubmit = (values: any) => {
    if (editingStore) {
      updateStore({
        ...editingStore,
        ...values,
        openDate: values.openDate.format('YYYY-MM-DD'),
      });
      message.success('门店信息更新成功');
    } else {
      const newStore: Store = {
        id: `store-${generateId()}`,
        ...values,
        openDate: values.openDate.format('YYYY-MM-DD'),
        baseline: {
          electricity: 0,
          water: 0,
          gas: 0,
          year: new Date().getFullYear() - 1,
        },
        createdAt: new Date().toISOString().split('T')[0],
      };
      addStore(newStore);
      setSelectedStoreId(newStore.id);
      message.success('门店添加成功');
    }
    setStoreModalVisible(false);
  };

  const handleDeleteStore = (id: string) => {
    deleteStore(id);
    if (selectedStoreId === id) {
      setSelectedStoreId(data.stores.length > 1 ? data.stores[0].id : null);
    }
    message.success('门店已删除');
  };

  const handleAddEnergyRecord = () => {
    if (!selectedStore) return;
    setEditingRecord(null);
    energyForm.resetFields();
    energyForm.setFieldsValue({
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
    });
    setEnergyModalVisible(true);
  };

  const handleEditEnergyRecord = (record: EnergyRecord) => {
    setEditingRecord(record);
    energyForm.setFieldsValue({
      ...record,
      date: dayjs(`${record.year}-${String(record.month).padStart(2, '0')}`, 'YYYY-MM'),
    });
    setEnergyModalVisible(true);
  };

  const handleEnergySubmit = async (values: any) => {
    if (!selectedStore) return;

    const year = values.date.year();
    const month = values.date.month() + 1;
    const recordId = `${selectedStore.id}-${year}-${month}`;

    const previousRecords = storeRecords
      .filter((r) => r.year < year || (r.year === year && r.month < month))
      .slice(-3);

    const newRecord: EnergyRecord = {
      id: recordId,
      storeId: selectedStore.id,
      year,
      month,
      electricity: values.electricity,
      water: values.water,
      gas: values.gas,
      billImages: editingRecord?.billImages || [],
      isAbnormal: editingRecord?.isAbnormal || detectAbnormal(
        { id: recordId, storeId: selectedStore.id, year, month, electricity: values.electricity, water: values.water, gas: values.gas, billImages: [], isAbnormal: false, remark: values.remark || '', createdAt: '' },
        previousRecords
      ),
      remark: values.remark || '',
      createdAt: editingRecord?.createdAt || new Date().toISOString().split('T')[0],
    };

    if (editingRecord) {
      updateEnergyRecord(newRecord);
      message.success('能耗记录更新成功');
    } else {
      const exists = data.energyRecords.find((r) => r.id === recordId);
      if (exists) {
        Modal.confirm({
          title: '记录已存在',
          content: '该月份的能耗记录已存在，是否覆盖？',
          onOk: () => {
            updateEnergyRecord(newRecord);
            message.success('能耗记录已更新');
          },
        });
      } else {
        addEnergyRecord(newRecord);
        message.success('能耗记录添加成功');
      }
    }
    setEnergyModalVisible(false);
  };

  const handleUploadBillImage = async (record: EnergyRecord) => {
    if (window.electronAPI?.selectBillImage) {
      const result = await window.electronAPI.selectBillImage();
      if (result.success && result.fileName && result.data) {
        const newImage: BillImage = {
          id: generateId(),
          fileName: result.fileName,
          data: result.data,
          uploadedAt: new Date().toISOString().split('T')[0],
        };
        const updatedRecord: EnergyRecord = {
          ...record,
          billImages: [...record.billImages, newImage],
        };
        updateEnergyRecord(updatedRecord);
        message.success('账单截图上传成功');
      }
    } else {
      message.info('请在桌面应用中使用此功能');
    }
  };

  const handleRemoveBillImage = (record: EnergyRecord, imageId: string) => {
    const updatedRecord: EnergyRecord = {
      ...record,
      billImages: record.billImages.filter((img) => img.id !== imageId),
    };
    updateEnergyRecord(updatedRecord);
  };

  const handleToggleAbnormal = (record: EnergyRecord) => {
    const updatedRecord: EnergyRecord = {
      ...record,
      isAbnormal: !record.isAbnormal,
    };
    updateEnergyRecord(updatedRecord);
    message.success(record.isAbnormal ? '已取消异常标记' : '已标记为异常');
  };

  const handleEditBaseline = () => {
    if (!selectedStore) return;
    baselineForm.setFieldsValue({
      baselineElectricity: selectedStore.baseline.electricity,
      baselineWater: selectedStore.baseline.water,
      baselineGas: selectedStore.baseline.gas,
      baselineYear: selectedStore.baseline.year,
    });
    setBaselineModalVisible(true);
  };

  const handleBaselineSubmit = (values: any) => {
    if (!selectedStore) return;
    updateStore({
      ...selectedStore,
      baseline: {
        electricity: values.baselineElectricity,
        water: values.baselineWater,
        gas: values.baselineGas,
        year: values.baselineYear,
      },
    });
    message.success('基准值设置成功');
    setBaselineModalVisible(false);
  };

  const getEnergyTrendOption = () => {
    const labels = storeRecords.map((r) => `${r.year}年${r.month}月`);
    return {
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        data: ['用电(kWh)', '用水(吨)', '用气(m³)'],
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
        data: labels,
        axisLabel: { rotate: 45, fontSize: 10 },
      },
      yAxis: [
        {
          type: 'value',
          name: '电/气',
          position: 'left',
        },
        {
          type: 'value',
          name: '水',
          position: 'right',
        },
      ],
      series: [
        {
          name: '用电(kWh)',
          type: 'bar',
          data: storeRecords.map((r) => r.electricity),
          itemStyle: { color: '#1890ff' },
          yAxisIndex: 0,
        },
        {
          name: '用气(m³)',
          type: 'bar',
          data: storeRecords.map((r) => r.gas),
          itemStyle: { color: '#fa8c16' },
          yAxisIndex: 0,
        },
        {
          name: '用水(吨)',
          type: 'line',
          smooth: true,
          data: storeRecords.map((r) => r.water),
          itemStyle: { color: '#13c2c2' },
          yAxisIndex: 1,
        },
      ],
    };
  };

  const energyColumns = [
    {
      title: '年月',
      dataIndex: 'month',
      key: 'month',
      width: 100,
      render: (_: any, record: EnergyRecord) => `${record.year}年${record.month}月`,
    },
    {
      title: '用电量 (kWh)',
      dataIndex: 'electricity',
      key: 'electricity',
      render: (val: number) => formatNumber(val),
    },
    {
      title: '用水量 (吨)',
      dataIndex: 'water',
      key: 'water',
      render: (val: number) => formatNumber(val),
    },
    {
      title: '用气量 (m³)',
      dataIndex: 'gas',
      key: 'gas',
      render: (val: number) => formatNumber(val),
    },
    {
      title: '碳排放量 (kgCO₂)',
      key: 'co2',
      render: (_: any, record: EnergyRecord) =>
        formatNumber(Math.round(calculateTotalCO2(record.electricity, record.gas, record.water))),
    },
    {
      title: '状态',
      key: 'status',
      width: 100,
      render: (_: any, record: EnergyRecord) =>
        record.isAbnormal ? <Tag color="red">异常</Tag> : <Tag color="green">正常</Tag>,
    },
    {
      title: '账单截图',
      key: 'images',
      width: 100,
      render: (_: any, record: EnergyRecord) => (
        <Space>
          <span>{record.billImages.length}张</span>
          <Button
            size="small"
            icon={<UploadOutlined />}
            onClick={() => handleUploadBillImage(record)}
          >
            上传
          </Button>
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: EnergyRecord) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEditEnergyRecord(record)}>
            编辑
          </Button>
          <Button
            size="small"
            danger={record.isAbnormal}
            type={record.isAbnormal ? 'primary' : 'default'}
            icon={<ExclamationCircleOutlined />}
            onClick={() => handleToggleAbnormal(record)}
          >
            {record.isAbnormal ? '取消异常' : '标记异常'}
          </Button>
        </Space>
      ),
    },
  ];

  if (data.stores.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 0' }}>
        <p style={{ fontSize: 48, marginBottom: 16 }}>🏨</p>
        <p style={{ fontSize: 16, color: '#00000073', marginBottom: 24 }}>暂无门店数据</p>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAddStore}>
          添加门店
        </Button>
      </div>
    );
  }

  return (
    <Layout style={{ height: '100%', background: 'transparent' }}>
      <Sider
        width={240}
        style={{ background: 'white', borderRadius: 8, overflow: 'hidden' }}
        theme="light"
      >
        <div style={{ padding: 16, borderBottom: '1px solid #f0f0f0' }}>
          <Button type="primary" icon={<PlusOutlined />} block onClick={handleAddStore}>
            添加门店
          </Button>
        </div>
        <List
          dataSource={data.stores}
          style={{ height: 'calc(100% - 64px)', overflow: 'auto' }}
          renderItem={(store) => (
            <List.Item
              key={store.id}
              onClick={() => setSelectedStoreId(store.id)}
              style={{
                cursor: 'pointer',
                padding: '12px 16px',
                background: selectedStoreId === store.id ? '#e6f7ff' : 'white',
                borderLeft: selectedStoreId === store.id ? '3px solid #1890ff' : '3px solid transparent',
              }}
            >
              <List.Item.Meta
                title={<span style={{ fontWeight: selectedStoreId === store.id ? 600 : 400 }}>{store.name}</span>}
                description={<span style={{ fontSize: 12, color: '#00000073' }}>{store.rooms}间客房</span>}
              />
            </List.Item>
          )}
        />
      </Sider>
      <Content style={{ padding: '0 16px', minWidth: 0 }}>
        {selectedStore && (
          <div>
            <Card style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ marginBottom: 8 }}>{selectedStore.name}</h2>
                  <p style={{ color: '#00000073', marginBottom: 16 }}>{selectedStore.address}</p>
                </div>
                <Space>
                  <Button icon={<SettingOutlined />} onClick={handleEditBaseline}>
                    基准值设置
                  </Button>
                  <Button icon={<EditOutlined />} onClick={() => handleEditStore(selectedStore)}>
                    编辑门店
                  </Button>
                  <Popconfirm
                    title="确定删除此门店？"
                    description="删除后相关能耗数据也将一并删除"
                    onConfirm={() => handleDeleteStore(selectedStore.id)}
                    okText="确定"
                    cancelText="取消"
                  >
                    <Button danger icon={<DeleteOutlined />}>
                      删除
                    </Button>
                  </Popconfirm>
                </Space>
              </div>
              <Row gutter={16}>
                <Col span={6}>
                  <Statistic title="建筑面积" value={selectedStore.area} suffix="㎡" />
                </Col>
                <Col span={6}>
                  <Statistic title="客房数量" value={selectedStore.rooms} suffix="间" />
                </Col>
                <Col span={6}>
                  <Statistic title="店长" value={selectedStore.manager} />
                </Col>
                <Col span={6}>
                  <Statistic title="开业时间" value={selectedStore.openDate} />
                </Col>
              </Row>
            </Card>

            <Card title="能耗趋势" style={{ marginBottom: 16 }}>
              <ReactECharts option={getEnergyTrendOption()} style={{ height: 280 }} />
            </Card>

            <Card
              title="能耗记录"
              extra={
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAddEnergyRecord}>
                  录入能耗
                </Button>
              }
            >
              <Table
                columns={energyColumns}
                dataSource={[...storeRecords].reverse()}
                rowKey="id"
                size="small"
                pagination={{ pageSize: 10 }}
              />
            </Card>

            {selectedStore.baseline && (
              <Card title="基准能耗（参考值）" style={{ marginTop: 16 }}>
                <Descriptions column={3} size="small">
                  <Descriptions.Item label="基准年份">
                    {selectedStore.baseline.year}年
                  </Descriptions.Item>
                  <Descriptions.Item label="年用电量">
                    {formatNumber(selectedStore.baseline.electricity)} kWh
                  </Descriptions.Item>
                  <Descriptions.Item label="年用水量">
                    {formatNumber(selectedStore.baseline.water)} 吨
                  </Descriptions.Item>
                  <Descriptions.Item label="年用气量">
                    {formatNumber(selectedStore.baseline.gas)} m³
                  </Descriptions.Item>
                  <Descriptions.Item label="年碳排放量">
                    {formatNumber(
                      Math.round(
                        calculateTotalCO2(
                          selectedStore.baseline.electricity,
                          selectedStore.baseline.gas,
                          selectedStore.baseline.water
                        )
                      )
                    )}{' '}
                    kgCO₂
                  </Descriptions.Item>
                </Descriptions>
              </Card>
            )}
          </div>
        )}
      </Content>

      <Modal
        title={editingStore ? '编辑门店' : '添加门店'}
        open={storeModalVisible}
        onCancel={() => setStoreModalVisible(false)}
        footer={null}
        width={520}
      >
        <Form form={storeForm} layout="vertical" onFinish={handleStoreSubmit}>
          <Form.Item name="name" label="门店名称" rules={[{ required: true, message: '请输入门店名称' }]}>
            <Input placeholder="请输入门店名称" />
          </Form.Item>
          <Form.Item name="address" label="门店地址" rules={[{ required: true, message: '请输入门店地址' }]}>
            <Input placeholder="请输入门店地址" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="area" label="建筑面积(㎡)" rules={[{ required: true, message: '请输入建筑面积' }]}>
                <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入建筑面积" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="rooms" label="客房数量(间)" rules={[{ required: true, message: '请输入客房数量' }]}>
                <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入客房数量" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="openDate" label="开业日期" rules={[{ required: true, message: '请选择开业日期' }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="manager" label="店长姓名" rules={[{ required: true, message: '请输入店长姓名' }]}>
                <Input placeholder="请输入店长姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="phone" label="联系电话" rules={[{ required: true, message: '请输入联系电话' }]}>
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setStoreModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                确定
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editingRecord ? '编辑能耗记录' : '录入能耗'}
        open={energyModalVisible}
        onCancel={() => setEnergyModalVisible(false)}
        footer={null}
        width={520}
      >
        <Form form={energyForm} layout="vertical" onFinish={handleEnergySubmit}>
          <Form.Item name="date" label="月份" rules={[{ required: true, message: '请选择月份' }]}>
            <DatePicker picker="month" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="electricity"
            label="用电量 (kWh)"
            rules={[{ required: true, message: '请输入用电量' }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入用电量" />
          </Form.Item>
          <Form.Item name="water" label="用水量 (吨)" rules={[{ required: true, message: '请输入用水量' }]}>
            <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入用水量" />
          </Form.Item>
          <Form.Item name="gas" label="用气量 (m³)" rules={[{ required: true, message: '请输入用气量' }]}>
            <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入用气量" />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} placeholder="请输入备注信息" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setEnergyModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                确定
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="设置基准值"
        open={baselineModalVisible}
        onCancel={() => setBaselineModalVisible(false)}
        footer={null}
        width={520}
      >
        <Form form={baselineForm} layout="vertical" onFinish={handleBaselineSubmit}>
          <Form.Item
            name="baselineYear"
            label="基准年份"
            rules={[{ required: true, message: '请输入基准年份' }]}
          >
            <InputNumber min={2000} max={2100} style={{ width: '100%' }} placeholder="请输入基准年份" />
          </Form.Item>
          <Form.Item
            name="baselineElectricity"
            label="年用电量 (kWh)"
            rules={[{ required: true, message: '请输入年用电量' }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入年用电量" />
          </Form.Item>
          <Form.Item
            name="baselineWater"
            label="年用水量 (吨)"
            rules={[{ required: true, message: '请输入年用水量' }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入年用水量" />
          </Form.Item>
          <Form.Item
            name="baselineGas"
            label="年用气量 (m³)"
            rules={[{ required: true, message: '请输入年用气量' }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入年用气量" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setBaselineModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                确定
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
};

export default StoreLedger;
