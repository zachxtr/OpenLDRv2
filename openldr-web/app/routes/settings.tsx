import {Tabs, TabsContent, TabsList, TabsTrigger} from "@/components/ui/tabs"
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "~/components/ui/card";
import React from "react";
import ProjectViewPage from "~/routes/projects/projects-view";
import UseCaseViewPage from "~/routes/use-cases/use-cases-view";
import FacilityViewPage from "~/routes/facilities/facilities-view";
import PluginViewPage from "~/routes/plugins/plugins-view";
import {useKeycloak} from '@react-keycloak/web';

export default function SettingsPage() {
    const {keycloak} = useKeycloak();
    
    // Create compatibility object for child components that still expect loaderData
    const loaderData = {
        parsedAccessToken: keycloak.token
    };

    return (
        <div className="w-full mx-auto p-4 bg-sidebar">
            <Card className="w-full h-full border border-gray-200 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-2xl font-semibold">Settings</CardTitle>
                    <CardDescription>Create, edit, and delete settings</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="projects" className="w-full">
                        <TabsList className={"bg-gray-200 mb-4"}>
                            <TabsTrigger className={"data-[state=active]:bg-blue-600 data-[state=active]:text-white"}
                                         value="projects">Projects</TabsTrigger>
                            <TabsTrigger className={"data-[state=active]:bg-blue-600 data-[state=active]:text-white"}
                                         value="useCases">Use Cases</TabsTrigger>
                            <TabsTrigger className={"data-[state=active]:bg-blue-600 data-[state=active]:text-white"}
                                         value="facilities">Facilities</TabsTrigger>
                            <TabsTrigger className={"data-[state=active]:bg-blue-600 data-[state=active]:text-white"}
                                         value="plugins">Plugins</TabsTrigger>
                        </TabsList>
                        <TabsContent value="projects">
                            <ProjectViewPage />
                        </TabsContent>
                        <TabsContent value="useCases">
                            <UseCaseViewPage />
                        </TabsContent>
                        <TabsContent value="facilities">
                            <FacilityViewPage />
                        </TabsContent>
                        <TabsContent value="plugins">
                            <PluginViewPage />
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    )
}