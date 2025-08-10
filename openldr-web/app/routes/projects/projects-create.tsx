import React from "react";
import {useKeycloak} from '@react-keycloak/web';
import {Input} from "~/components/ui/input";
import {Textarea} from "~/components/ui/textarea";
import {Button} from "~/components/ui/button";
import {Switch} from "~/components/ui/switch";
import {zodResolver} from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import {z} from "zod";
import {Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage} from "~/components/ui/form";
import {useToast} from "~/hooks/use-toast";
import {createProject, deleteProject, updateProject} from "~/restClients/projectRestClient";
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

const formSchema = z.object({
    projectName: z
        .string()
        .min(2, "Project name must be at least 2 characters")
        .max(100, "Project name cannot exceed 100 characters"),
    description: z
        .string()
        .max(500, "Description cannot exceed 500 characters")
        .optional(),
    isEnabled: z.boolean(),
});

const requiredFields = ["projectName"];

export function ProjectCreatePage({project, onClose}) {
    const {keycloak} = useKeycloak();
    const {toast} = useToast();

    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: {
            projectName: project?.projectName || "",
            description: project?.description || "",
            isEnabled: typeof project?.isEnabled === "boolean" ? project.isEnabled : false,
        },
    });

    async function onSubmit(values) {
        try {
            if (!project) {
                await createProject(values, keycloak.token);
                toast({
                    title: "Project Created",
                    description: "Project created successfully!",
                    className: "bg-green-300 text-black",
                });
            } else {
                await updateProject(project.projectId, values, keycloak.token);
                toast({
                    title: "Project Updated",
                    description: "Project updated successfully!",
                    className: "bg-green-300 text-black",
                });
            }
            onClose();
        } catch (error) {
            console.error("Error in project operation:", error);
            toast({
                variant: "destructive",
                title: project ? "Project update failed" : "Project creation failed",
                description: error.message || "An error occurred",
            });
        }
    }

    async function onSubmitDeleteProject() {
        try {
            await deleteProject(project.projectId, keycloak.token);
            toast({
                title: "Project Deleted",
                description: "Project deleted successfully!",
                className: "bg-green-300 text-black",
            });
            onClose();
        } catch (error) {
            console.error("Error deleting project:", error);
            toast({
                variant: "destructive",
                title: "Project deletion failed",
                description: error.message || "An error occurred",
            });
        }
    }

    return (
        <div className={"px-5 pt-2 pb-5"}>
            {project && (
                <div className="pb-5">
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button className="bg-red-600">Delete</Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md bg-white">
                            <DialogHeader>
                                <DialogTitle>Delete Project</DialogTitle>
                                <DialogDescription>
                                    Are you sure you want to delete this project? This action cannot be undone.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter className="sm:justify-start">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">Cancel</Button>
                                </DialogClose>
                                <Button type="button" variant="destructive" onClick={onSubmitDeleteProject}>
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
                        <div className="flex flex-row gap-4">
                            <FormField
                                control={form.control}
                                name="projectName"
                                render={({field}) => (
                                    <FormItem className="flex-1">
                                        <FormLabel className="text-gray-700">
                                            Project Name
                                            {requiredFields.includes("projectName") &&
                                              <span className="text-black-500 ml-1">*</span>}
                                        </FormLabel>
                                        <FormDescription>Enter a descriptive name for the project</FormDescription>
                                        <FormControl>
                                            <Input placeholder="e.g., Test Project"
                                                   className="bg-gray-100" {...field} />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="isEnabled"
                                render={({field}) => (
                                    <FormItem className="flex-1">
                                        <FormLabel className="text-gray-700">Enabled</FormLabel>
                                        <FormDescription>Toggle to enable or disable the project</FormDescription>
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
                            name="description"
                            render={({field}) => (
                                <FormItem>
                                    <FormLabel className="text-gray-700">
                                        Description
                                        {requiredFields.includes("description") &&
                                          <span className="text-black-500 ml-1">*</span>}
                                    </FormLabel>
                                    <FormDescription>Enter a description for the project</FormDescription>
                                    <FormControl>
                                        <Textarea
                                            placeholder="e.g., Description for the project..."
                                            className="bg-gray-100 w-full h-32 resize-y"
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
                            {project ? "Update" : "Create"}
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}