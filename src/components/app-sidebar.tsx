import {
    Settings,
    User,
    LayoutDashboard,
    IdCard,
    Backpack
} from "lucide-react"
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar"

// This is your data structure (we will make this draggable later!)
const items = [
    { title: "Court Management", url: "#", icon: LayoutDashboard },
    { title: "Player Management", url: "#", icon: User },
    { title: "Membership", url: "#", icon: IdCard },
    { title: "Equipment Loans", url: "#", icon: Backpack },
    { title: "Settings", url: "#", icon: Settings },
]

export function AppSidebar({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (tab: string) => void }) {
    return (
        <Sidebar collapsible="offcanvas">
            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>Bath Badminton</SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu>
                            {items.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton 
                                      isActive={activeTab === item.title}
                                      onClick={(e) => {
                                        e.preventDefault()
                                        setActiveTab(item.title)
                                      }}
                                    >
                                        <item.icon />
                                        <span>{item.title}</span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    )
}