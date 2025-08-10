import {useIsClient} from "~/hooks/use-client"
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar"
import {Button} from "./ui/button"
import {
    ArrowLeftToLine,
    ArrowRightToLine,
    ExternalLink,
    FileText, FolderOpenDot,
    Group,
    LayoutDashboard, LogOut, Plug,
    Rss,
    Settings, SquareStack,
    Users
} from "lucide-react"
import {SidebarSeparator} from "@/components/ui/sidebar"
import {routes} from "~/routes"
import {useNavigate} from "react-router"
import { useKeycloak } from '@react-keycloak/web';
import { useState } from 'react';

export default function LeftNav() {
    const isClient = useIsClient()
    const {toggleSidebar, state: SidebarState} = useSidebar()
    const iconSpacing = SidebarState === "expanded" ? "items-start" : "items-center"
    const footerSpacing = SidebarState === "expanded" ? "items-end" : "items-center"
    const listItemWidth = SidebarState === "expanded" ? "w-full" : ""

    const navigate = useNavigate()
    const { keycloak, initialized } = useKeycloak();

    // Don't render navigation until Keycloak is initialized
    if (!isClient || !initialized) {
        return null;
    }

    const handleNavigation = (route: string) => {
        try {
            navigate(route);
        } catch (error) {
            console.error('Navigation error:', error);
        }
    };

    return (
        isClient && (
            <Sidebar collapsible="icon">
                <SidebarContent className="bg-white flex flex-col h-full">
                    {/* Logo Banner - Fixed at top */}
                    <div className="w-full p-4 border-b border-gray-200 flex-shrink-0">
                        <img 
                            src="/OpenODRv2Logo.png" 
                            alt="OpenLDR Logo" 
                            className="w-full h-auto max-h-16 object-contain"
                        />
                    </div>
                    
                    {/* Main Navigation - Fixed, takes remaining space */}
                    <div className="flex-shrink-0">
                        <SidebarMenu className={`flex flex-col ${iconSpacing}`}>
                            <SidebarMenuItem className={listItemWidth}>
                                <SidebarMenuButton onClick={() => handleNavigation(routes.dashboard)}>
                                    <LayoutDashboard/>
                                    Dashboard
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem className={listItemWidth}>
                                <SidebarMenuButton onClick={() => handleNavigation(routes.users)}>
                                    <Users/>
                                    Users
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem className={listItemWidth}>
                                <SidebarMenuButton onClick={() => handleNavigation(routes["data-feeds"])}>
                                    <Rss/>
                                    Data Feeds
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem className={listItemWidth}>
                                <SidebarMenuButton onClick={() => handleNavigation(routes.dataEntry)}>
                                    <FileText/>
                                    Data Entry
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem className={listItemWidth}>
                                <SidebarMenuButton onClick={() => handleNavigation(routes.settings)}>
                                    <Settings/>
                                    Settings
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem className={listItemWidth}>
                                <SidebarMenuButton onClick={() => {
                                    if (keycloak && keycloak.logout) {
                                        keycloak.logout();
                                    }
                                }}>
                                    <LogOut/>
                                    Logout
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                        <SidebarSeparator />
                    </div>
                </SidebarContent>
                <SidebarFooter className={`flex flex-col bg-white flex-shrink-0`}>
                    <div className="w-full overflow-y-auto" style={{ maxHeight: 'calc(100vh - 400px)' }}>
                        <SidebarGroup>
                            <SidebarMenu className={`flex flex-col ${iconSpacing}`}>
                                {import.meta.env.VITE_APISIX_DASHBOARD_URL && (
                                    <SidebarMenuItem className={listItemWidth}>
                                        <SidebarMenuButton 
                                            asChild
                                            tooltip="APISIX Dashboard"
                                        >
                                            <a 
                                                href={import.meta.env.VITE_APISIX_DASHBOARD_URL} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="flex items-center justify-between w-full"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <img 
                                                        src="/assets/apisix-favicon.svg"
                                                        alt="APISIX" 
                                                        className="w-4 h-4"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none';
                                                        }}
                                                    />
                                                    APISIX
                                                </div>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )}
                                {import.meta.env.VITE_KEYCLOAK_DASHBOARD_URL && (
                                    <SidebarMenuItem className={listItemWidth}>
                                        <SidebarMenuButton 
                                            asChild
                                            tooltip="Keycloak Dashboard"
                                        >
                                            <a 
                                                href={import.meta.env.VITE_KEYCLOAK_DASHBOARD_URL} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="flex items-center justify-between w-full"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <img 
                                                        src="/assets/keycloak-favicon.svg"
                                                        alt="Keycloak" 
                                                        className="w-4 h-4"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none';
                                                        }}
                                                    />
                                                    Keycloak
                                                </div>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )}
                                {import.meta.env.VITE_MINIO_DASHBOARD_URL && (
                                    <SidebarMenuItem className={listItemWidth}>
                                        <SidebarMenuButton 
                                            asChild
                                            tooltip="MinIO Dashboard"
                                        >
                                            <a 
                                                href={import.meta.env.VITE_MINIO_DASHBOARD_URL} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="flex items-center justify-between w-full"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <img 
                                                        src="/assets/minio-favicon.ico"
                                                        alt="MinIO" 
                                                        className="w-4 h-4"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none';
                                                        }}
                                                    />
                                                    MinIO
                                                </div>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )}
                                {import.meta.env.VITE_OPENSEARCH_DASHBOARD_URL && (
                                    <SidebarMenuItem className={listItemWidth}>
                                        <SidebarMenuButton 
                                            asChild
                                            tooltip="OpenSearch Dashboard"
                                        >
                                            <a 
                                                href={import.meta.env.VITE_OPENSEARCH_DASHBOARD_URL} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="flex items-center justify-between w-full"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <img 
                                                        src="/assets/opensearch-favicon.png"
                                                        alt="OpenSearch" 
                                                        className="w-4 h-4"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none';
                                                        }}
                                                    />
                                                    OpenSearch
                                                </div>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )}
                                {import.meta.env.VITE_REDIS_DASHBOARD_URL && (
                                    <SidebarMenuItem className={listItemWidth}>
                                        <SidebarMenuButton 
                                            asChild
                                            tooltip="Redis Dashboard"
                                        >
                                            <a 
                                                href={import.meta.env.VITE_REDIS_DASHBOARD_URL} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="flex items-center justify-between w-full"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <img 
                                                        src="/assets/redis-favicon.ico"
                                                        alt="Redis" 
                                                        className="w-4 h-4"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none';
                                                        }}
                                                    />
                                                    Redis
                                                </div>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )}
                                {import.meta.env.VITE_KAFKA_DASHBOARD_URL && (
                                    <SidebarMenuItem className={listItemWidth}>
                                        <SidebarMenuButton 
                                            asChild
                                            tooltip="Kafka Dashboard"
                                        >
                                            <a 
                                                href={import.meta.env.VITE_KAFKA_DASHBOARD_URL} 
                                                target="_blank" 
                                                rel="noopener noreferrer"
                                                className="flex items-center justify-between w-full"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <img 
                                                        src="/assets/kafka-favicon.ico"
                                                        alt="Kafka" 
                                                        className="w-4 h-4"
                                                        onError={(e) => {
                                                            e.currentTarget.style.display = 'none';
                                                        }}
                                                    />
                                                    Kafka
                                                </div>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )}
                            </SidebarMenu>
                        </SidebarGroup>
                    </div>
                    <div className={`flex ${footerSpacing}`}>
                        <Button variant="ghost" size="sm" onClick={toggleSidebar}>
                            {SidebarState === "expanded" ? <ArrowLeftToLine/> : <ArrowRightToLine/>}
                        </Button>
                    </div>
                </SidebarFooter>
            </Sidebar>
        )
    )
}

