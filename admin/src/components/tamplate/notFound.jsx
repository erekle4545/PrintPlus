import React from "react";
import { Link } from "react-router-dom";
import { Button, Result } from "antd";

const NotFound = () => (
    <Result
        status="404"
        title="404"
        subTitle="გვერდი ვერ მოიძებნა."
        extra={<Link to="/dashboard"><Button type="primary">მთავარ გვერდზე დაბრუნება</Button></Link>}
    />
);

export default NotFound;
