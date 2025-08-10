import React, {useState} from "react";
import {useKeycloak} from '@react-keycloak/web';
import {Input} from "~/components/ui/input";
import {Button} from "~/components/ui/button";
import {zodResolver} from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import {z} from "zod";
import {Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage,} from "~/components/ui/form";
import {useToast} from "~/hooks/use-toast";
import {createPlugin, deletePlugin, updatePlugin} from "~/restClients/pluginRestClient";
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
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "~/components/ui/select";
import {Textarea} from "~/components/ui/textarea";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const formSchema = z.object({
    pluginType: z.enum(["schema", "recipient"], {
        required_error: "Plugin type is required",
        invalid_type_error: "Plugin type must be either schema or recipient",
    }),
    pluginName: z
        .string()
        .min(2, "Plugin name must be at least 2 characters")
        .max(100, "Plugin name cannot exceed 100 characters"),
    pluginVersion: z
        .string()
        .regex(/^\d+\.\d+\.\d+$/, "Plugin version must follow semantic versioning (e.g., 1.0.0)"),
    pluginMinioObjectPath: z.string().min(1, "A file must be selected"),
    securityLevel: z.enum(["low", "medium", "high"], {
        required_error: "Security level is required",
        invalid_type_error: "Security level must be low, medium, or high",
    }),
    notes: z.string().max(2000, "Notes cannot exceed 2000 characters").optional(),
}).refine(
    (data) => {
        if (data.pluginMinioObjectPath) {
            const fileName = data.pluginMinioObjectPath.toLowerCase();
            return fileName.endsWith(".js");
        }
        return true;
    },
    {
        message: "File must be a JavaScript file (.js)",
        path: ["pluginMinioObjectPath"],
    }
);

const requiredFields = [
    "pluginType",
    "pluginName",
    "pluginVersion",
    "pluginMinioObjectPath",
    "securityLevel",
];

export function PluginCreatePage({plugin, onClose}) {
    const {keycloak} = useKeycloak();
    const {toast} = useToast();
    const [selectedFile, setSelectedFile] = useState(null);

    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: {
            pluginType: plugin?.pluginType || "",
            pluginName: plugin?.pluginName || "",
            pluginVersion: plugin?.pluginVersion || "",
            pluginMinioObjectPath: plugin?.pluginMinioObjectPath || "",
            securityLevel: plugin?.securityLevel || "high",
            notes: plugin?.notes || "",
        },
    });

    async function onSubmit(values) {
        try {
            const formData = new FormData();
            formData.append("pluginType", values.pluginType);
            formData.append("pluginName", values.pluginName);
            formData.append("pluginVersion", values.pluginVersion);
            formData.append("securityLevel", values.securityLevel);
            formData.append("config", "{}");
            if (values.notes) {
                formData.append("notes", values.notes);
            }
            if (selectedFile) {
                formData.append("pluginData", selectedFile);
            }

            if (!plugin) {
                await createPlugin(formData, keycloak.token);
                toast({
                    title: "Plugin Created",
                    description: "Plugin created successfully!",
                    className: "bg-green-300 text-black",
                });
            } else {
                if (!plugin.pluginId) {
                    throw new Error("Plugin ID is missing for update");
                }
                await updatePlugin(plugin.pluginId, formData, keycloak.token);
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
                                name="pluginType"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Plugin Type
                                            {requiredFields.includes("pluginType") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormDescription>Select the type of plugin</FormDescription>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger className="bg-gray-100">
                                                    <SelectValue placeholder="Select plugin type"/>
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="schema">Schema</SelectItem>
                                                <SelectItem value="recipient">Recipient</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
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
                                                placeholder="e.g., Test Schema Plugin"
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
                            <FormField
                                control={form.control}
                                name="pluginMinioObjectPath"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Plugin File
                                            {requiredFields.includes("pluginMinioObjectPath") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormDescription>
                                            {plugin && field.value ? (
                                                <>Selected file: {field.value.split("/").pop()}</>
                                            ) : (
                                                <>Select a JavaScript file (.js) for the plugin</>
                                            )}
                                        </FormDescription>
                                        <FormControl>
                                            <Input
                                                type="file"
                                                accept=".js"
                                                className="bg-gray-100 h-10 py-2 file:px-1 file:bg-blue-500 file:text-white file:rounded-md"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                        if (file.size > MAX_FILE_SIZE) {
                                                            form.setError("pluginMinioObjectPath", {
                                                                type: "manual",
                                                                message: "File size must not exceed 10MB",
                                                            });
                                                            return;
                                                        }
                                                        setSelectedFile(file);
                                                        field.onChange(file.name);
                                                    } else {
                                                        setSelectedFile(null);
                                                        field.onChange(plugin?.pluginMinioObjectPath || "");
                                                    }
                                                }}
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
                                        <FormDescription>Select the security level for the plugin</FormDescription>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                        >
                            Cancel
                        </Button>
                        <Button className="bg-blue-600 hover:bg-blue-400" type="submit">
                            {plugin ? "Update" : "Create"}
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}