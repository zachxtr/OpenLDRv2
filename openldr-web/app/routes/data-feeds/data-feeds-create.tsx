import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "~/components/ui/card";
import React, {useEffect, useState} from "react";
import {useToast} from "~/hooks/use-toast";
import {useLocation, useNavigate} from "react-router";
import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import { z } from "zod";
import {routes} from "~/routes";
import {createDataFeed, deleteDataFeed, updateDataFeed} from "~/restClients/dataFeedRestClient";
import {
    Dialog, DialogClose,
    DialogContent,
    DialogDescription, DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "~/components/ui/dialog";
import {Button} from "~/components/ui/button";
import {Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage} from "~/components/ui/form";
import {Input} from "~/components/ui/input";
import {Switch} from "~/components/ui/switch";
import {getAllFacilities} from "~/restClients/facilityRestClient";
import {getPluginsByType} from "~/restClients/pluginRestClient";
import {getAllProjects} from "~/restClients/projectRestClient";
import {getAllUseCases} from "~/restClients/useCaseRestClient";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "~/components/ui/select";
import {useKeycloak} from '@react-keycloak/web';

const formSchema = z.object({
    dataFeedName: z
        .string()
        .min(2, "Data feed name must be at least 2 characters")
        .max(100, "Data feed name cannot exceed 100 characters"),
    facilityId: z
        .string()
        .regex(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
            "Facility ID must be a valid UUID"
        ),
    schemaPluginId: z
        .string().optional(),
        // .regex(
        //     /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
        //     "Schema plugin ID must be a valid UUID"
        // ),
    mapperPluginId: z
        .string().optional(),
        // .regex(
        //     /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
        //     "Mapper plugin ID must be a valid UUID"
        // ),
    recipientPluginId: z
        .string().optional(),
        // .regex(
        //     /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
        //     "Recipient plugin ID must be a valid UUID"
        // ),
    projectId: z
        .string()
        .regex(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
            "Project ID must be a valid UUID"
        ),
    useCaseId: z
        .string()
        .regex(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
            "Use case ID must be a valid UUID"
        ),
    isEnabled: z.boolean(),
    isProtected: z.boolean(),
});

const requiredFields = ["facilityId", "projectId", "useCaseId"];

export default function DataFeedCreatePage() {
    const {keycloak} = useKeycloak();
    const [loading, setLoading] = useState(true);
    const [facilities, setFacilities] = useState([]);
    const [schemaPlugins, setSchemaPlugins] = useState([]);
    const [mapperPlugins, setMapperPlugins] = useState([]);
    const [recipientPlugins, setRecipientPlugins] = useState([]);
    const [projects, setProjects] = useState([]);
    const [useCases, setUseCases] = useState([]);
    
    useEffect(() => {
        if (keycloak.authenticated && keycloak.token) {
            loadData();
        }
    }, [keycloak.authenticated, keycloak.token]);
    
    const loadData = async () => {
        try {
            setLoading(true);
            const [
                facilitiesData,
                schemaPluginsData,
                mapperPluginsData,
                recipientPluginsData,
                projectsData,
                useCasesData
            ] = await Promise.all([
                getAllFacilities(keycloak.token),
                getPluginsByType("schema", keycloak.token),
                getPluginsByType("mapper", keycloak.token),
                getPluginsByType("recipient", keycloak.token),
                getAllProjects(keycloak.token, true),
                getAllUseCases(keycloak.token, true)
            ]);
            
            setFacilities(facilitiesData);
            setSchemaPlugins(schemaPluginsData);
            setMapperPlugins(mapperPluginsData);
            setRecipientPlugins(recipientPluginsData);
            setProjects(projectsData);
            setUseCases(useCasesData);
        } catch (error) {
            console.error("Data load error:", error);
        } finally {
            setLoading(false);
        }
    };
    const { toast } = useToast();
    const location = useLocation();
    const navigate = useNavigate();

    const defaultIsEnabled = typeof location.state?.isEnabled === "boolean" ? location.state.isEnabled : false;
    const defaultIsProtected = typeof location.state?.isProtected === "boolean" ? location.state.isProtected : false;

    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: {
            dataFeedName: location.state?.dataFeedName || "",
            facilityId: location.state?.facilityId || "",
            schemaPluginId: location.state?.schemaPluginId || "",
            mapperPluginId: location.state?.mapperPluginId || "",
            recipientPluginId: location.state?.recipientPluginId || "",
            projectId: location.state?.projectId || "",
            useCaseId: location.state?.useCaseId || "",
            isEnabled: defaultIsEnabled,
            isProtected: defaultIsProtected,
        },
    });

    async function onSubmit(values) {
        try {
            if (!location.state) {
                await createDataFeed(values, keycloak.token);
                toast({
                    title: "Data Feed Created",
                    description: "Data eed created successfully!",
                    className: "bg-green-300 text-black",
                });
                setTimeout(() => navigate(routes['data-feeds']), 500);
            } else {
                await updateDataFeed(location.state.dataFeedId, values, keycloak.token);
                toast({
                    title: "Data Feed Updated",
                    description: "Data eed updated successfully!",
                    className: "bg-green-300 text-black",
                });
                setTimeout(() => navigate(routes['data-feeds']), 500);
            }
        } catch (error) {
            console.error("Error in data feed operation:", error);
            toast({
                variant: "destructive",
                title: location.state ? "Data Feed update failed" : "Data Feed creation failed",
                description: error.message || "An error occurred",
            });
        }
    }

    async function onSubmitDeleteDataFeed(dataFeedId) {
        if (location.state?.isProtected) {
            toast({
                variant: "destructive",
                title: "Data Feed deletion failed",
                description: "Cannot delete protected data feed.",
            });
            return;
        }

        try {
            await deleteDataFeed(dataFeedId, keycloak.token);
            toast({
                title: "Data Feed Deleted",
                description: "Data feed deleted successfully!",
                className: "bg-green-300 text-black",
            });
            setTimeout(() => navigate(routes['data-feeds']), 500);
        } catch (error) {
            console.error("Error deleting data feed:", error);
            toast({
                variant: "destructive",
                title: "Data Feed deletion failed",
                description: error.message || "An error occurred",
            });
        }
    }



    if (loading) {
        return <div className="w-full mx-auto p-4 text-center">Loading...</div>;
    }

    return (
        <div className="w-full mx-auto p-4 bg-sidebar">
            <Dialog>
                <Card className="w-full h-full">
                    <CardHeader>
                        {!location.state ? (
                            <div>
                                <CardTitle className="text-2xl font-semibold">Create Data Feed</CardTitle>
                                <CardDescription>Create a new data feed</CardDescription>
                            </div>
                        ) : (
                            <div>
                                <CardTitle className="text-2xl font-semibold">Update Data Feed</CardTitle>
                                <CardDescription>Update existing data feed</CardDescription>
                            </div>
                        )}
                    </CardHeader>
                    <CardContent>
                        {location.state && (
                            <div className="pb-5">
                                <DialogTrigger asChild>
                                    <Button 
                                        className={location.state.isProtected 
                                            ? "bg-gray-400 text-muted-foreground cursor-not-allowed ml-auto" 
                                            : "bg-red-600 ml-auto"
                                        }
                                        disabled={location.state.isProtected}
                                        onClick={(e) => {
                                            if (location.state.isProtected) {
                                                e.preventDefault();
                                                e.stopPropagation();
                                            }
                                        }}
                                    >
                                        Delete {location.state.isProtected && "(Protected)"}
                                    </Button>
                                </DialogTrigger>
                            </div>
                        )}
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                <div className="space-y-4">
                                    <div className="flex flex-row gap-4">
                                        <FormField
                                            control={form.control}
                                            name="dataFeedName"
                                            render={({ field }) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">
                                                        Data Feed Name
                                                        {requiredFields.includes("dataFeedName") && (
                                                            <span className="text-black-500 ml-1">*</span>
                                                        )}
                                                    </FormLabel>
                                                    <FormDescription>Enter a descriptive name for the data feed</FormDescription>
                                                    <FormControl>
                                                        <Input
                                                            placeholder="e.g., Test Data Feed"
                                                            className="bg-gray-100"
                                                            {...field}
                                                        />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500" />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="isEnabled"
                                            render={({ field }) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">
                                                        Enabled
                                                    </FormLabel>
                                                    <FormDescription>Toggle to enable or disable the data feed</FormDescription>
                                                    <FormControl>
                                                        <Switch
                                                            checked={field.value}
                                                            onCheckedChange={(checked) => {
                                                                field.onChange(checked);
                                                            }}
                                                            className="bg-gray-100 data-[state=checked]:bg-gray-400"
                                                            {...field}
                                                        />
                                                    </FormControl>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                        control={form.control}
                                        name="isProtected"
                                        render={({ field }) => (
                                            <FormItem className="flex-1">
                                                <FormLabel className="text-gray-700">
                                                    Protected
                                                </FormLabel>
                                                <FormDescription>Toggle to protect the data feed</FormDescription>
                                                <FormControl>
                                                    <Switch
                                                        checked={field.value}
                                                        onCheckedChange={(checked) => {
                                                            field.onChange(checked);
                                                        }}
                                                        className="bg-gray-100 data-[state=checked]:bg-gray-400"
                                                        {...field}
                                                    />
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />
                                    </div>
                                    <FormField
                                        control={form.control}
                                        name="facilityId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-gray-700">
                                                    Facility
                                                    {requiredFields.includes("facilityId") && (
                                                        <span className="text-black-500 ml-1">*</span>
                                                    )}
                                                </FormLabel>
                                                <FormDescription>Select a facility</FormDescription>
                                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="bg-gray-100">
                                                            <SelectValue placeholder="Select a facility" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {facilities.map((facility) => (
                                                            <SelectItem key={facility.facilityId} value={facility.facilityId}>
                                                                {facility.facilityName || facility.facilityId}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage className="text-red-500" />
                                            </FormItem>
                                        )}
                                    />
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <FormField
                                            control={form.control}
                                            name="schemaPluginId"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="text-gray-700">
                                                        Schema Plugin
                                                        {requiredFields.includes("schemaPluginId") && (
                                                            <span className="text-black-500 ml-1">*</span>
                                                        )}
                                                    </FormLabel>
                                                    <FormDescription>Select a schema plugin</FormDescription>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger className="bg-gray-100">
                                                                <SelectValue placeholder="Select a schema plugin" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {schemaPlugins.map((plugin) => (
                                                                <SelectItem key={plugin.pluginId} value={plugin.pluginId}>
                                                                    {plugin.pluginName || plugin.pluginId}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage className="text-red-500" />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="mapperPluginId"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="text-gray-700">
                                                        Mapper Plugin
                                                        {requiredFields.includes("mapperPluginId") && (
                                                            <span className="text-black-500 ml-1">*</span>
                                                        )}
                                                    </FormLabel>
                                                    <FormDescription>Select a mapper plugin</FormDescription>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger className="bg-gray-100">
                                                                <SelectValue placeholder="Select a mapper plugin" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {mapperPlugins.map((plugin) => (
                                                                <SelectItem key={plugin.pluginId} value={plugin.pluginId}>
                                                                    {plugin.pluginName || plugin.pluginId}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage className="text-red-500" />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="recipientPluginId"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="text-gray-700">
                                                        Recipient Plugin
                                                        {requiredFields.includes("recipientPluginId") && (
                                                            <span className="text-black-500 ml-1">*</span>
                                                        )}
                                                    </FormLabel>
                                                    <FormDescription>Select a recipient plugin</FormDescription>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger className="bg-gray-100">
                                                                <SelectValue placeholder="Select a recipient plugin" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {recipientPlugins.map((plugin) => (
                                                                <SelectItem key={plugin.pluginId} value={plugin.pluginId}>
                                                                    {plugin.pluginName || plugin.pluginId}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage className="text-red-500" />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <FormField
                                            control={form.control}
                                            name="projectId"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="text-gray-700">
                                                        Project
                                                        {requiredFields.includes("projectId") && (
                                                            <span className="text-black-500 ml-1">*</span>
                                                        )}
                                                    </FormLabel>
                                                    <FormDescription>Select a project</FormDescription>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger className="bg-gray-100">
                                                                <SelectValue placeholder="Select a project" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {projects.map((project) => (
                                                                <SelectItem key={project.projectId} value={project.projectId}>
                                                                    {project.projectName || project.projectId}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage className="text-red-500" />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="useCaseId"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel className="text-gray-700">
                                                        Use Case
                                                        {requiredFields.includes("useCaseId") && (
                                                            <span className="text-black-500 ml-1">*</span>
                                                        )}
                                                    </FormLabel>
                                                    <FormDescription>Select a use case</FormDescription>
                                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger className="bg-gray-100">
                                                                <SelectValue placeholder="Select a use case" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {useCases.map((useCase) => (
                                                                <SelectItem key={useCase.useCaseId} value={useCase.useCaseId}>
                                                                    {useCase.useCaseName || useCase.useCaseId}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage className="text-red-500" />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>
                            </form>
                        </Form>
                    </CardContent>
                    <CardFooter className="flex justify-end space-x-2">
                        <Button
                            variant="secondary"
                            onClick={() => {
                                form.reset();
                                navigate(routes['data-feeds']);
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            className="bg-blue-600 hover:bg-blue-400"
                            type="submit"
                            onClick={form.handleSubmit(onSubmit)}
                        >
                            {!location.state ? 'Create' : 'Update'}
                        </Button>
                    </CardFooter>
                </Card>
                <DialogContent className="sm:max-w-md bg-white">
                    <DialogHeader>
                        <DialogTitle>Delete Data Feed</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this data feed? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="sm:justify-start">
                        <DialogClose asChild>
                            <Button type="button" variant="secondary">Cancel</Button>
                        </DialogClose>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={async () => {
                                await onSubmitDeleteDataFeed(location.state?.dataFeedId);
                            }}
                        >
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}