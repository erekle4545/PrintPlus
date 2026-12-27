import React from "react";
import { Link } from "react-router-dom";
import { Breadcrumb, Typography } from "antd";

const LiveStep = ({ name }) => (
    <div style={{ marginBottom: 16 }}>
        <Typography.Title level={3} style={{ marginBottom: 4 }}>{name}</Typography.Title>
        <Breadcrumb items={[{ title: <Link to="/dashboard">დეშბორდი</Link> }, { title: name }]} />
    </div>
);

export default LiveStep;
