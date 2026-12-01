"use client";

import { useState } from "react";
import AdminSidebar from "./AdminSidebar";
import AdminTopbar from "./AdminTopbar";

export default function AdminWorkspace({ name, children }: { name: string; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  function toggleNavigation() {
    if (window.matchMedia("(max-width: 700px)").matches) setMobileOpen((value) => !value);
    else setCollapsed((value) => !value);
  }
  return <div className={`admin-layout${collapsed ? " nav-collapsed" : ""}${mobileOpen ? " mobile-nav-open" : ""}`}>
    <AdminSidebar collapsed={collapsed}/>
    {mobileOpen && <button className="admin-nav-scrim" aria-label="Close admin navigation" onClick={() => setMobileOpen(false)}/>}
    <div className="admin-main"><AdminTopbar name={name} onToggle={toggleNavigation}/><div className="admin-content">{children}</div></div>
  </div>;
}
