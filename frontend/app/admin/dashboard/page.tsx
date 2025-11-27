"use client";

import Layout from "@/components/Layout";
import Link from "next/link";
import {
  Building2,
  Users,
  Settings,
  BarChart3,
  ArrowRight,
} from "lucide-react";

// -----------------------------------------
// MAIN DASHBOARD COMPONENT
// -----------------------------------------

export default function AdminDashboard() {
  const links = [
    {
      icon: Building2,
      title: "Colleges",
      href: "/admin/colleges",
      gradient: "from-purple-500 to-pink-500",
    },
    {
      icon: Users,
      title: "Users",
      href: "/admin/users",
      gradient: "from-blue-500 to-cyan-500",
    },
    {
      icon: BarChart3,
      title: "Analytics",
      href: "/admin/analytics",
      gradient: "from-green-500 to-emerald-500",
    },
    {
      icon: Settings,
      title: "Settings",
      href: "/admin/settings",
      gradient: "from-yellow-500 to-orange-500",
    },
  ];

  return (
    <Layout role="SUPER_ADMIN">
      <div className="px-4 py-6">

        {/* PAGE HEADER */}
        <div className="mb-8">
          <h1 className="text-4xl font-extrabold mb-2 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            Super Admin Dashboard
          </h1>
          <p className="text-purple-400 text-lg">
            System-wide management & control panel
          </p>
        </div>

        {/* GRID CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

          {links.map((link, index) => {
            const Icon = link.icon;

            return (
              <Link
                key={index}
                href={link.href}
                className="group relative bg-gradient-to-br from-gray-900 to-black 
                p-6 rounded-2xl border border-purple-500/20
                hover:border-purple-500/50 transition-all duration-300
                hover:scale-[1.04] hover:shadow-purple-500/20 hover:shadow-2xl"
              >
                {/* Soft Glow */}
                <div
                  className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${link.gradient}
                  opacity-25 rounded-full blur-2xl pointer-events-none`}
                />

                {/* Icon */}
                <div
                  className={`relative bg-gradient-to-br ${link.gradient} 
                  w-14 h-14 rounded-xl flex items-center justify-center mb-4 
                  group-hover:scale-110 transition-transform duration-300 ease-out`}
                >
                  <Icon className="h-8 w-8 text-white" />
                </div>

                {/* Title */}
                <h3 className="text-xl font-bold text-white mb-2">
                  {link.title}
                </h3>

                {/* CTA (shows on hover) */}
                <div className="flex items-center text-purple-400 opacity-0 group-hover:opacity-100 transition-all duration-300">
                  <span className="text-sm font-semibold">Manage</span>
                  <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-2 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
