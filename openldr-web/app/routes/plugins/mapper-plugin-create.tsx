import React, {useState} from "react";
import {useKeycloak} from '@react-keycloak/web';
import {Input} from "~/components/ui/input";
import {Button} from "~/components/ui/button";
import {zodResolver} from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import {z} from "zod";
import {Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage,} from "~/components/ui/form";
import {useToast} from "~/hooks/use-toast";
import {
    createMapperPlugin,
    deletePlugin,
    regenerateMapperPlugin,
    updateMapperPlugin,
} from "~/restClients/pluginRestClient";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "~/components/ui/dialog";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue,} from "~/components/ui/select";
import {Textarea} from "~/components/ui/textarea";
import {Loader2} from "lucide-react";

const formSchema = z.object({
    pluginName: z
        .string()
        .min(2, "Plugin name must be at least 2 characters")
        .max(100, "Plugin name cannot exceed 100 characters"),
    pluginVersion: z
        .string()
        .regex(/^\d+\.\d+\.\d+$/, "Plugin version must follow semantic versioning (e.g., 1.0.0)"),
    oclUrl: z
        .string()
        .url("Must be a valid URL")
        .min(1, "OCL URL is required"),
    orgId: z
        .string()
        .min(1, "Organization is required"),
    sourceId: z
        .string()
        .min(1, "Source is required"),
    auth: z.string().optional(),
    securityLevel: z.enum(["low", "medium", "high"], {
        required_error: "Security level is required",
        invalid_type_error: "Security level must be low, medium, or high",
    }),
    notes: z.string().max(2000, "Notes cannot exceed 2000 characters").optional(),
});

const requiredFields = [
    "pluginName",
    "pluginVersion",
    "oclUrl",
    "orgId",
    "sourceId",
    "securityLevel",
];

export function MapperPluginCreatePage({plugin, onClose}) {
    const {keycloak} = useKeycloak();
    const {toast} = useToast();
    const [isLoading, setIsLoading] = useState(false);

    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: {
            pluginName: plugin?.pluginName || "",
            pluginVersion: plugin?.pluginVersion || "",
            oclUrl: plugin?.config?.oclUrl || "",
            orgId: plugin?.config?.orgId || "",
            sourceId: plugin?.config?.sourceId || "",
            auth: plugin?.config?.auth || "",
            securityLevel: plugin?.securityLevel || "high",
            notes: plugin?.notes || "",
        },
    });

    async function onSubmitRegenerate() {
        // Validate form before proceeding
        const isValid = await form.trigger();
        if (!isValid) {
            toast({
                variant: "destructive",
                title: "Validation Error",
                description: "Please fill in all required fields before regenerating.",
            });
            return;
        }

        setIsLoading(true);
        try {
            const values = form.getValues();

            if (plugin && values.pluginVersion === plugin.pluginVersion) {
                throw new Error("Plugin version must be updated to regenerate the plugin.");
            }

            const pluginData = {
                pluginName: values.pluginName,
                pluginVersion: values.pluginVersion,
                securityLevel: values.securityLevel,
                config: {
                    oclUrl: values.oclUrl,
                    orgId: values.orgId,
                    sourceId: values.sourceId,
                    auth: values.auth || "",
                },
                notes: values.notes || undefined,
            };

            await regenerateMapperPlugin(plugin.pluginId, pluginData, keycloak.token);

            toast({
                title: "Plugin Regenerated",
                description: "Plugin regenerated successfully!",
                className: "bg-green-300 text-black",
            });
            onClose();
        } catch (error) {
            console.error("Error in mapper plugin regeneration:", error);
            toast({
                variant: "destructive",
                title: "Failed to regenerate mapper plugin",
                description: error.message || "An error occurred",
            });
        } finally {
            setIsLoading(false);
        }
    }

    async function onSubmit(values) {
        setIsLoading(true);
        try {
            if (plugin) {
                const configChanged =
                    values.oclUrl !== (plugin.config?.oclUrl || "") ||
                    values.orgId !== (plugin.config?.orgId || "") ||
                    values.sourceId !== (plugin.config?.sourceId || "") ||
                    values.auth !== (plugin.config?.auth || "");

                if (configChanged && values.pluginVersion === plugin.pluginVersion) {
                    throw new Error("Plugin version must be updated when config values are changed.");
                }
            }

            const pluginData = {
                pluginName: values.pluginName,
                pluginVersion: values.pluginVersion,
                securityLevel: values.securityLevel,
                config: {
                    oclUrl: values.oclUrl,
                    orgId: values.orgId,
                    sourceId: values.sourceId,
                    auth: values.auth || "",
                },
                notes: values.notes || undefined,
            };

            if (!plugin) {
                await createMapperPlugin(pluginData, keycloak.token);
                toast({
                    title: "Plugin Created",
                    description: "Plugin created successfully!",
                    className: "bg-green-300 text-black",
                });
            } else {
                if (!plugin.pluginId) {
                    throw new Error("Plugin ID is missing for update");
                }
                await updateMapperPlugin(plugin.pluginId, pluginData, keycloak.token);
                toast({
                    title: "Plugin Updated",
                    description: "Plugin updated successfully!",
                    className: "bg-green-300 text-black",
                });
            }
            onClose();
        } catch (error) {
            console.error("Error in plugin operation:", error);
            toast({
                variant: "destructive",
                title: plugin ? "Plugin update failed" : "Plugin creation failed",
                description: error.message || "An error occurred",
            });
        } finally {
            setIsLoading(false);
        }
    }

    async function onSubmitDeletePlugin() {
        if (!plugin?.pluginId) {
            toast({
                variant: "destructive",
                title: "Plugin deletion failed",
                description: "Plugin ID is missing",
            });
            return;
        }
        setIsLoading(true);
        try {
            await deletePlugin(plugin.pluginId, keycloak.token);
            toast({
                title: "Plugin Deleted",
                description: "Plugin deleted successfully!",
                className: "bg-green-300 text-black",
            });
            onClose();
        } catch (error) {
            console.error("Error deleting plugin:", error);
            toast({
                variant: "destructive",
                title: "Plugin deletion failed",
                description: error.message || "An error occurred",
            });
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="px-5 pt-2 pb-5">
            {plugin && (
                <div className="pb-5">
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button className="bg-red-600">Delete</Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md bg-white">
                            <DialogHeader>
                                <DialogTitle>Delete Plugin</DialogTitle>
                                <DialogDescription>
                                    Are you sure you want to delete this plugin? This action cannot be undone.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter className="sm:justify-start">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">Cancel</Button>
                                </DialogClose>
                                <Button type="button" variant="destructive" onClick={onSubmitDeletePlugin}>
                                    Delete
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            )}
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="pluginName"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Plugin Name
                                            {requiredFields.includes("pluginName") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormDescription>Enter a descriptive name for the plugin</FormDescription>
                                        <FormControl>
                                            <Input
                                                placeholder="e.g., Test Mapper Plugin"
                                                className="bg-gray-100"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="pluginVersion"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Plugin Version
                                            {requiredFields.includes("pluginVersion") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormDescription>
                                            Enter the version in semantic format (e.g., 1.0.0)
                                        </FormDescription>
                                        <FormControl>
                                            <Input
                                                placeholder="e.g., 1.0.0"
                                                className="bg-gray-100"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="oclUrl"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            OCL URL
                                            {requiredFields.includes("oclUrl") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormDescription>Enter the OCL URL for the plugin</FormDescription>
                                        <FormControl>
                                            <Input
                                                placeholder="e.g., https://api.example.com"
                                                className="bg-gray-100"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="orgId"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Organization
                                            {requiredFields.includes("orgId") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormDescription>Enter the organization</FormDescription>
                                        <FormControl>
                                            <Input
                                                placeholder="e.g., ZLAB"
                                                className="bg-gray-100"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="sourceId"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Source
                                            {requiredFields.includes("sourceId") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormDescription>Enter the source</FormDescription>
                                        <FormControl>
                                            <Input
                                                placeholder="e.g., OpenLDR"
                                                className="bg-gray-100"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="auth"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Authentication
                                        </FormLabel>
                                        <FormDescription>Enter authentication details (optional)</FormDescription>
                                        <FormControl>
                                            <Input
                                                placeholder="e.g., API key or token"
                                                className="bg-gray-100"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="securityLevel"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Security Level
                                            {requiredFields.includes("securityLevel") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormDescription>
                                            System generated by Open Concept Lab (OCL)
                                        </FormDescription>
                                        <Select onValueChange={field.onChange} defaultValue={field.value} disabled={true}>
                                            <FormControl>
                                                <SelectTrigger className="bg-gray-100">
                                                    <SelectValue placeholder="Select security level"/>
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="low">Low</SelectItem>
                                                <SelectItem value="medium">Medium</SelectItem>
                                                <SelectItem value="high">High</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                        </div>
                        <FormField
                            control={form.control}
                            name="notes"
                            render={({field}) => (
                                <FormItem>
                                    <FormLabel className="text-gray-700">Notes</FormLabel>
                                    <FormDescription>Additional notes about the plugin (optional)</FormDescription>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Enter any additional notes"
                                            className="bg-gray-100 w-full h-24 p-2 rounded-md"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage className="text-red-500"/>
                                </FormItem>
                            )}
                        />
                    </div>
                    <div className="flex justify-end space-x-2">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => {
                                form.reset();
                                onClose();
                            }}
                            disabled={isLoading}
                        >
                            Cancel
                        </Button>
                        {plugin && (
                            <Button
                                type="button"
                                className="bg-green-600 hover:bg-green-400"
                                disabled={isLoading}
                                onClick={onSubmitRegenerate}
                            >
                                {isLoading ? (
                                    <Loader2 className="h-8 w-8 animate-spin text-gray-500"/>
                                ) : null}
                                Regenerate
                            </Button>
                        )}
                        <Button
                            className="bg-blue-600 hover:bg-blue-400"
                            type="submit"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <Loader2 className="h-8 w-8 animate-spin text-gray-500"/>
                            ) : null}
                            {plugin ? "Update" : "Create"}
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}