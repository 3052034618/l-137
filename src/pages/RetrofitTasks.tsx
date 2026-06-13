import React, { useState } from 'react';
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  InputNumber,
  Progress,
  Tag,
  Space,
  Card,
  Row,
  Col,
  Statistic,
  Tabs,
  message,
  Popconfirm,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  WarningOutlined,
  ToolOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useData } from '../context/DataContext';
import { Task, TaskType, TaskStatus } from '../types';
import {
  getTaskTypeLabel,
  getTaskStatusLabel,
  getTaskStatusColor,
  formatNumber,
  generateId,
} from '../utils';

const { Option } = Select;
const { TabPane } = Tabs;
const { TextArea } = Input;

const RetrofitTasks: React.FC = () => {
  const { data, addTask, updateTask, deleteTask } = useData();
  const { tasks, stores } = data;

  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [viewingTask, setViewingTask] = useState<Task | null>(null);
  const [form] = Form.useForm();
  const [activeTab, setActiveTab] = useState<string>('all');

  const handleAddTask = () => {
    setEditingTask(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    form.setFieldsValue({
      ...task,
      startDate: dayjs(task.startDate),
      endDate: dayjs(task.endDate),
    });
    setModalVisible(true);
  };

  const handleViewTask = (task: Task) => {
    setViewingTask(task);
    setDetailVisible(true);
  };

  const handleSubmit = (values: any) => {
    const taskData: Task = {
      id: editingTask?.id || `task-${generateId()}`,
      storeId: values.storeId,
      type: values.type,
      name: values.name,
      description: values.description || '',
      assignee: values.assignee,
      assigneePhone: values.assigneePhone || '',
      startDate: values.startDate.format('YYYY-MM-DD'),
      endDate: values.endDate.format('YYYY-MM-DD'),
      status: values.status,
      progress: values.progress || 0,
      beforeEnergy: values.beforeEnergy || null,
      afterEnergy: values.afterEnergy || null,
      cost: values.cost || 0,
      remark: values.remark || '',
      createdAt: editingTask?.createdAt || new Date().toISOString().split('T')[0],
    };

    if (editingTask) {
      updateTask(taskData);
      message.success('任务更新成功');
    } else {
      addTask(taskData);
      message.success('任务创建成功');
    }
    setModalVisible(false);
  };

  const handleDeleteTask = (id: string) => {
    deleteTask(id);
    message.success('任务已删除');
  };

  const handleUpdateProgress = (task: Task, progress: number) => {
    let status: TaskStatus = task.status;
    if (progress === 100) {
      status = 'completed';
    } else if (progress > 0) {
      status = 'in-progress';
    } else {
      status = 'pending';
    }
    updateTask({ ...task, progress, status });
    message.success('进度已更新');
  };

  const filteredTasks = tasks.filter((task) => {
    if (activeTab === 'all') return true;
    return task.status === activeTab;
  });

  const getStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case 'completed':
        return <CheckOutlined />;
      case 'in-progress':
        return <ToolOutlined />;
      case 'pending':
        return <ClockCircleOutlined />;
      case 'overdue':
        return <WarningOutlined />;
      default:
        return null;
    }
  };

  const stats = {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === 'pending').length,
    inProgress: tasks.filter((t) => t.status === 'in-progress').length,
    completed: tasks.filter((t) => t.status === 'completed').length,
    overdue: tasks.filter((t) => t.status === 'overdue').length,
    totalCost: tasks.reduce((sum, t) => sum + t.cost, 0),
    totalSaved: tasks
      .filter((t) => t.beforeEnergy && t.afterEnergy)
      .reduce((sum, t) => sum + ((t.beforeEnergy || 0) - (t.afterEnergy || 0)), 0),
  };

  const columns = [
    {
      title: '任务名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (text: string, record: Task) => (
        <a onClick={() => handleViewTask(record)}>{text}</a>
      ),
    },
    {
      title: '所属门店',
      dataIndex: 'storeId',
      key: 'storeId',
      width: 150,
      render: (storeId: string) => stores.find((s) => s.id === storeId)?.name || '-',
    },
    {
      title: '改造类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: TaskType) => (
        <Tag color="blue">{getTaskTypeLabel(type)}</Tag>
      ),
    },
    {
      title: '责任人',
      dataIndex: 'assignee',
      key: 'assignee',
      width: 100,
    },
    {
      title: '进度',
      dataIndex: 'progress',
      key: 'progress',
      width: 180,
      render: (progress: number) => (
        <Progress percent={progress} size="small" status={progress === 100 ? 'success' : 'active'} />
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: TaskStatus) => (
        <Tag icon={getStatusIcon(status)} color={getTaskStatusColor(status)}>
          {getTaskStatusLabel(status)}
        </Tag>
      ),
    },
    {
      title: '截止日期',
      dataIndex: 'endDate',
      key: 'endDate',
      width: 120,
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_: any, record: Task) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => handleEditTask(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确定删除此任务？"
            onConfirm={() => handleDeleteTask(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={4}>
          <Card>
            <Statistic
              title="总任务数"
              value={stats.total}
              suffix="项"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic
              title="进行中"
              value={stats.inProgress}
              suffix="项"
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic
              title="已完成"
              value={stats.completed}
              suffix="项"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic
              title="已逾期"
              value={stats.overdue}
              suffix="项"
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic
              title="总投入"
              value={formatNumber(stats.totalCost)}
              prefix="¥"
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card>
            <Statistic
              title="已节能"
              value={formatNumber(stats.totalSaved)}
              suffix="kWh/月"
              valueStyle={{ color: '#13c2c2' }}
            />
          </Card>
        </Col>
      </Row>

      <Card
        tabBarExtraContent={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAddTask}>
            新建任务
          </Button>
        }
      >
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab={`全部 (${stats.total})`} key="all" />
          <TabPane tab={`待开始 (${stats.pending})`} key="pending" />
          <TabPane tab={`进行中 (${stats.inProgress})`} key="in-progress" />
          <TabPane tab={`已完成 (${stats.completed})`} key="completed" />
          <TabPane tab={`已逾期 (${stats.overdue})`} key="overdue" />
        </Tabs>

        <Table
          columns={columns}
          dataSource={filteredTasks}
          rowKey="id"
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title={editingTask ? '编辑改造任务' : '新建改造任务'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item name="storeId" label="所属门店" rules={[{ required: true, message: '请选择门店' }]}>
            <Select placeholder="请选择门店">
              {stores.map((store) => (
                <Option key={store.id} value={store.id}>
                  {store.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="type" label="改造类型" rules={[{ required: true, message: '请选择改造类型' }]}>
            <Select placeholder="请选择改造类型">
              <Option value="air-conditioner">空调改造</Option>
              <Option value="lighting">照明改造</Option>
              <Option value="water">节水改造</Option>
              <Option value="other">其他改造</Option>
            </Select>
          </Form.Item>
          <Form.Item name="name" label="任务名称" rules={[{ required: true, message: '请输入任务名称' }]}>
            <Input placeholder="请输入任务名称" />
          </Form.Item>
          <Form.Item name="description" label="任务描述">
            <TextArea rows={3} placeholder="请输入任务描述" />
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="assignee" label="责任人" rules={[{ required: true, message: '请输入责任人' }]}>
                <Input placeholder="请输入责任人姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="assigneePhone" label="联系电话">
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="startDate" label="开始日期" rules={[{ required: true, message: '请选择开始日期' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="endDate" label="截止日期" rules={[{ required: true, message: '请选择截止日期' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="status" label="状态" rules={[{ required: true, message: '请选择状态' }]}>
                <Select placeholder="请选择状态">
                  <Option value="pending">待开始</Option>
                  <Option value="in-progress">进行中</Option>
                  <Option value="completed">已完成</Option>
                  <Option value="overdue">已逾期</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="progress"
                label="完成进度(%)"
                rules={[{ required: true, message: '请输入进度' }]}
              >
                <InputNumber min={0} max={100} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="beforeEnergy" label="改造前能耗">
                <InputNumber min={0} style={{ width: '100%' }} placeholder="kWh/月" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="afterEnergy" label="改造后能耗">
                <InputNumber min={0} style={{ width: '100%' }} placeholder="kWh/月" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="cost" label="投入费用(元)">
                <InputNumber min={0} style={{ width: '100%' }} placeholder="元" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="remark" label="备注">
            <TextArea rows={2} placeholder="请输入备注信息" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit">
                确定
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="任务详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailVisible(false)}>
            关闭
          </Button>,
          <Button
            key="edit"
            type="primary"
            onClick={() => {
              if (viewingTask) {
                handleEditTask(viewingTask);
                setDetailVisible(false);
              }
            }}
          >
            编辑
          </Button>,
        ]}
        width={600}
      >
        {viewingTask && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <h3 style={{ marginBottom: 8 }}>{viewingTask.name}</h3>
              <Space>
                <Tag color={getTaskStatusColor(viewingTask.status)}>
                  {getTaskStatusLabel(viewingTask.status)}
                </Tag>
                <Tag color="blue">{getTaskTypeLabel(viewingTask.type)}</Tag>
              </Space>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ marginBottom: 8 }}>
                <Progress percent={viewingTask.progress} status={viewingTask.progress === 100 ? 'success' : 'active'} />
              </div>
            </div>

            <Row gutter={16}>
              <Col span={12}>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: '#00000073', fontSize: 12, marginBottom: 4 }}>所属门店</div>
                  <div>{stores.find((s) => s.id === viewingTask.storeId)?.name || '-'}</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: '#00000073', fontSize: 12, marginBottom: 4 }}>责任人</div>
                  <div>{viewingTask.assignee} ({viewingTask.assigneePhone || '-'})</div>
                </div>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={12}>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: '#00000073', fontSize: 12, marginBottom: 4 }}>开始日期</div>
                  <div>{viewingTask.startDate}</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: '#00000073', fontSize: 12, marginBottom: 4 }}>截止日期</div>
                  <div>{viewingTask.endDate}</div>
                </div>
              </Col>
            </Row>

            <div style={{ marginBottom: 16 }}>
              <div style={{ color: '#00000073', fontSize: 12, marginBottom: 4 }}>任务描述</div>
              <div>{viewingTask.description || '-'}</div>
            </div>

            {viewingTask.beforeEnergy !== null && (
              <Card size="small" title="节能效果对比" style={{ marginBottom: 16 }}>
                <Row gutter={16}>
                  <Col span={8}>
                    <Statistic
                      title="改造前"
                      value={viewingTask.beforeEnergy}
                      suffix="kWh/月"
                      valueStyle={{ fontSize: 16 }}
                    />
                  </Col>
                  <Col span={8}>
                    <Statistic
                      title="改造后"
                      value={viewingTask.afterEnergy || '-'}
                      suffix="kWh/月"
                      valueStyle={{ fontSize: 16, color: '#52c41a' }}
                    />
                  </Col>
                  <Col span={8}>
                    <Statistic
                      title="节能量"
                      value={
                        viewingTask.afterEnergy !== null
                          ? formatNumber(viewingTask.beforeEnergy - viewingTask.afterEnergy)
                          : '-'
                      }
                      suffix="kWh/月"
                      valueStyle={{ fontSize: 16, color: '#52c41a' }}
                    />
                  </Col>
                </Row>
                {viewingTask.afterEnergy !== null && (
                  <div style={{ marginTop: 8, textAlign: 'center' }}>
                    <Tag color="green">
                      节能率: {(((viewingTask.beforeEnergy - viewingTask.afterEnergy) / viewingTask.beforeEnergy) * 100).toFixed(1)}%
                    </Tag>
                  </div>
                )}
              </Card>
            )}

            <div style={{ marginBottom: 12 }}>
              <div style={{ color: '#00000073', fontSize: 12, marginBottom: 4 }}>投入费用</div>
              <div>¥{formatNumber(viewingTask.cost)}</div>
            </div>

            <div>
              <div style={{ color: '#00000073', fontSize: 12, marginBottom: 4 }}>备注</div>
              <div>{viewingTask.remark || '-'}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default RetrofitTasks;
