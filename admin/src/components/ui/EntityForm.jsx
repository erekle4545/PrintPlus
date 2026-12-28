import React from 'react';
import { Card, Col, Form, Row, Spin, Switch } from 'antd';
import { useParams } from 'react-router-dom';
import PageCard from './PageCard';
import UseButtonBar from '../../store/hooks/global/useButtonBar';

/** გადამრთველი სათაურით, გვერდითა პანელისთვის */
export const SwitchRow = ({ label, checked, onChange, disabled, id }) => (
    <div className="switch-row">
        <label htmlFor={id}>{label}</label>
        <Switch id={id} checked={checked} onChange={onChange} disabled={Boolean(disabled)} />
    </div>
);

/** დამატება/რედაქტირების გვერდის ჩარჩო: მთავარი ბარათი და გვერდითა პანელი */
const EntityForm = ({ title, onSubmit, loading, saving, canSave = true, alert, switches, tabs, activeTab, onTabChange, aside, children }) => {
    const params = useParams();
    const leave = params.id || localStorage.getItem('sureAlert') === '1' ? null : true;

    return (
        <form onSubmit={onSubmit} noValidate>
            <Form component={false} layout="vertical">
                <Row gutter={[16, 16]}>
                    <Col xs={24} lg={17} xl={18}>
                        <PageCard
                            title={title}
                            leave={leave}
                            tabList={tabs}
                            activeTabKey={activeTab}
                            onTabChange={onTabChange}
                        >
                            {alert}
                            {loading && params.id ? (
                                <div className="center-box"><Spin size="large" /></div>
                            ) : children}
                        </PageCard>
                    </Col>
                    <Col xs={24} lg={7} xl={6}>
                        <div className="form-aside">
                            <Card size="small">
                                <UseButtonBar loading={saving} disabled={!canSave} />
                                {switches}
                            </Card>
                            {aside}
                        </div>
                    </Col>
                </Row>
            </Form>
        </form>
    );
};

export default EntityForm;

/** ფორმის შიგთავსი ორ სვეტად: ძირითადი ველები და ვიწრო მარჯვენა სვეტი */
export const FormColumns = ({ side, children }) => (
    <Row gutter={24}>
        <Col xs={24} xl={16}>{children}</Col>
        <Col xs={24} xl={8}>{side}</Col>
    </Row>
);
