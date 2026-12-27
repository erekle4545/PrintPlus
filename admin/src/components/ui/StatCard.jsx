import React from "react";
import { Card, Progress, Statistic } from "antd";
import AnimatedNumber from "./AnimatedNumber";

/** დეშბორდის სტატისტიკის ბარათი */
const StatCard = ({ title, value, icon, color, suffix, decimals, percent, note, loading }) => (
    <Card size="small" className="stat-card" loading={loading}>
        <span className="stat-icon" style={{ color, backgroundColor: `${color}1f` }}>{icon}</span>
        <Statistic
            title={title}
            value={value}
            suffix={suffix}
            formatter={() => <AnimatedNumber value={value} decimals={decimals} />}
        />
        {percent !== undefined && <Progress percent={percent} showInfo={false} size="small" strokeColor={color} />}
        {note && <div className="text-muted stat-note">{note}</div>}
    </Card>
);

export default StatCard;
