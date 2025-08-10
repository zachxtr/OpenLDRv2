import React from "react";
import {Input} from "~/components/ui/input";
import {Button} from "~/components/ui/button";
import {zodResolver} from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import {z} from "zod";
import {Form, FormControl, FormField, FormItem, FormLabel, FormMessage} from "~/components/ui/form";
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "~/components/ui/card";
import {useToast} from "~/hooks/use-toast";
import {useLocation, useNavigate} from "react-router";
import {createUser, deleteUser, updateUser} from "~/restClients/userRestClient";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "~/components/ui/dialog";
import {routes} from "~/routes";
import {useKeycloak} from '@react-keycloak/web';

const formSchema = z.object({
    firstName: z.string().min(2, "First Name must be at least 2 characters").max(50),
    lastName: z.string().min(2, "Last Name must be at least 2 characters").max(100),
    email: z.string().email("Invalid email address").min(2, "Email must be at least 2 characters").max(50),
    phoneNumber: z
        .string()
        .min(7, "Phone number must be at least 7 characters")
        .max(15, "Phone number cannot exceed 15 characters")
        .regex(
            /^\+?[1-9]\d{1,14}$/,
            "Phone number must be in a valid format (e.g., +12025550123 or 2025550123)"
        ),
});

const requiredFields = ["firstName", "lastName", "email", "phoneNumber"];

export default function UserCreatePage() {
    const {keycloak} = useKeycloak();
    const {toast} = useToast();
    const location = useLocation();
    const navigate = useNavigate();

    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: {
            firstName: location.state?.firstName || "",
            lastName: location.state?.lastName || "",
            email: location.state?.email || "",
            phoneNumber: location.state?.phoneNumber || "",
        },
    });

    async function onSubmit(values) {
        try {
            if (!location.state) {
                await createUser(values, keycloak.token);
                toast({
                    title: "User Created",
                    description: "User created successfully!",
                    className: "bg-green-300 text-black",
                });
            } else {
                await updateUser(location.state.userId, values, keycloak.token);
                toast({
                    title: "User Updated",
                    description: "User updated successfully!",
                    className: "bg-green-300 text-black",
                });
            }
            setTimeout(() => navigate(routes['users']), 500);
        } catch (error) {
            console.error("Error in user operation:", error);
            toast({
                variant: "destructive",
                title: location.state ? "User update failed" : "User creation failed",
                description: error.message || "An error occurred",
            });
        }
    }

    async function onSubmitDeleteUser() {
        try {
            await deleteUser(location.state?.userId, keycloak.token);
            toast({
                title: "User Deleted",
                description: "User deleted successfully!",
                className: "bg-green-300 text-black",
            });
            setTimeout(() => navigate(routes['users']), 500);
        } catch (error) {
            console.error("Error deleting user:", error);
            toast({
                variant: "destructive",
                title: "User deletion failed",
                description: error.message || "An error occurred",
            });
        }
    }

    return (
        <div className="w-full mx-auto p-4 bg-sidebar">
            <Dialog>
                <Card className="w-full h-full">
                    <CardHeader>
                        {!location.state ? (
                            <div>
                                <CardTitle className="text-2xl font-semibold">Create User</CardTitle>
                                <CardDescription>Create a new user</CardDescription>
                            </div>
                        ) : (
                            <div>
                                <CardTitle className="text-2xl font-semibold">Update User</CardTitle>
                                <CardDescription>Update existing user</CardDescription>
                            </div>
                        )}
                    </CardHeader>
                    <CardContent>
                        {location.state && (
                            <div className="pb-5">
                                <DialogTrigger asChild>
                                    <Button className="bg-red-600 ml-auto">Delete</Button>
                                </DialogTrigger>
                            </div>
                        )}
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                <div className="space-y-4">
                                    <h3 className="text-lg font-semibold text-gray-700">User Information</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <FormField
                                            control={form.control}
                                            name="firstName"
                                            render={({field}) => (
                                                <FormItem>
                                                    <FormLabel className="text-gray-700">
                                                        First Name
                                                        {requiredFields.includes("firstName") && (
                                                            <span className="text-black-500 ml-1">*</span>
                                                        )}
                                                    </FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="First Name"
                                                               className="bg-gray-100" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="lastName"
                                            render={({field}) => (
                                                <FormItem>
                                                    <FormLabel className="text-gray-700">
                                                        Last Name
                                                        {requiredFields.includes("lastName") && (
                                                            <span className="text-black-500 ml-1">*</span>
                                                        )}
                                                    </FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="Last Name"
                                                               className="bg-gray-100" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <FormField
                                            control={form.control}
                                            name="email"
                                            render={({field}) => (
                                                <FormItem>
                                                    <FormLabel className="text-gray-700">
                                                        Email
                                                        {requiredFields.includes("email") && (
                                                            <span className="text-black-500 ml-1">*</span>
                                                        )}
                                                    </FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="Email" className="bg-gray-100" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="phoneNumber"
                                            render={({field}) => (
                                                <FormItem>
                                                    <FormLabel className="text-gray-700">
                                                        Phone Number
                                                        {requiredFields.includes("phoneNumber") && (
                                                            <span className="text-black-500 ml-1">*</span>
                                                        )}
                                                    </FormLabel>
                                                    <FormControl>
                                                        <Input placeholder="Phone Number"
                                                               className="bg-gray-100" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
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
                                navigate(routes['users']);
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
                        <DialogTitle>Delete User</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this user? This action cannot be undone.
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
                                await onSubmitDeleteUser();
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