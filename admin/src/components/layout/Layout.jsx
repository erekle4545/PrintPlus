import React from "react";
import { Outlet } from "react-router-dom";
import { Layout as AntLayout } from "antd";
import SidebarNav from "../tamplate/sidebarNav";
import TopNav from "../tamplate/topNav";
import Footer from "../tamplate/footer";

const Layout = () => {
    return (
        <AntLayout className="app-shell">
            <SidebarNav />
            <AntLayout className="app-main">
                <TopNav />
                <AntLayout.Content className="app-content">
                    <Outlet />
                </AntLayout.Content>
                <Footer />
            </AntLayout>
        </AntLayout>
    );
};

export default Layout;
