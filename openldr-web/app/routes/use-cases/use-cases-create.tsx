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
import {createUseCase, deleteUseCase, updateUseCase} from "~/restClients/useCaseRestClient";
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
    useCaseName: z
        .string()
        .min(2, "Use case name must be at least 2 characters")
        .max(100, "Use case name cannot exceed 100 characters"),
    description: z
        .string()
        .max(500, "Description cannot exceed 500 characters")
        .optional(),
    isEnabled: z.boolean(),
});

const requiredFields = ["useCaseName"];

export function UseCaseCreatePage({useCase, onClose}) {
    const {keycloak} = useKeycloak();
    const {toast} = useToast();

    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: {
            useCaseName: useCase?.useCaseName || "",
            description: useCase?.description || "",
            isEnabled: typeof useCase?.isEnabled === "boolean" ? useCase.isEnabled : false,
        },
    });

    async function onSubmit(values) {
        try {
            if (!useCase) {
                await createUseCase(values, keycloak.token);
                toast({
                    title: "Use Case Created",
                    description: "Use case created successfully!",
                    className: "bg-green-300 text-black",
                });
            } else {
                if (!useCase.useCaseId) {
                    throw new Error("Use case ID is missing for update");
                }
                await updateUseCase(useCase.useCaseId, values, keycloak.token);
                toast({
                    title: "Use Case Updated",
                    description: "Use case updated successfully!",
                    className: "bg-green-300 text-black",
                });
            }
            onClose();
        } catch (error) {
            console.error("Error in use case operation:", error);
            toast({
                variant: "destructive",
                title: useCase ? "Use case update failed" : "Use case creation failed",
                description: error.message || "An error occurred",
            });
        }
    }

    async function onSubmitDeleteUseCase() {
        if (!useCase?.useCaseId) {
            toast({
                variant: "destructive",
                title: "Use case deletion failed",
                description: "Use case ID is missing",
            });
            return;
        }
        try {
            await deleteUseCase(useCase.useCaseId, keycloak.token);
            toast({
                title: "Use Case Deleted",
                description: "Use case deleted successfully!",
                className: "bg-green-300 text-black",
            });
            onClose();
        } catch (error) {
            console.error("Error deleting use case:", error);
            toast({
                variant: "destructive",
                title: "Use case deletion failed",
                description: error.message || "An error occurred",
            });
        }
    }

    return (
        <div className="px-5 pt-2 pb-5">
            {useCase && (
                <div className="pb-5">
                    <Dialog>
                        <DialogTrigger asChild>
                            <Button className="bg-red-600">Delete</Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md bg-white">
                            <DialogHeader>
                                <DialogTitle>Delete Use Case</DialogTitle>
                                <DialogDescription>
                                    Are you sure you want to delete this use case? This action cannot be undone.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter className="sm:justify-start">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">Cancel</Button>
                                </DialogClose>
                                <Button type="button" variant="destructive" onClick={onSubmitDeleteUseCase}>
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
                                name="useCaseName"
                                render={({field}) => (
                                    <FormItem className="flex-1">
                                        <FormLabel className="text-gray-700">
                                            Use Case Name
                                            {requiredFields.includes("useCaseName") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormDescription>Enter a descriptive name for the use case</FormDescription>
                                        <FormControl>
                                            <Input placeholder="e.g., Test Use Case"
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
                                        <FormDescription>Toggle to enable or disable the use case</FormDescription>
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
                                        {requiredFields.includes("description") && (
                                            <span className="text-black-500 ml-1">*</span>
                                        )}
                                    </FormLabel>
                                    <FormDescription>Enter a description for the use case</FormDescription>
                                    <FormControl>
                                        <Textarea
                                            placeholder="e.g., Description for the use case..."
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
                            {useCase ? "Update" : "Create"}
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}