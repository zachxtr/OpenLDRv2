import React, {useState} from "react";
import {useKeycloak} from '@react-keycloak/web';
import {Input} from "~/components/ui/input";
import {Button} from "~/components/ui/button";
import {zodResolver} from "@hookform/resolvers/zod";
import {useForm} from "react-hook-form";
import {z} from "zod";
import {Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage} from "~/components/ui/form";
import {useToast} from "~/hooks/use-toast";
import {createFacility, deleteFacility, updateFacility} from "~/restClients/facilityRestClient";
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
    facilityCode: z.string().min(2, "Facility Code must be at least 2 characters").max(50),
    facilityName: z.string().min(2, "Facility Name must be at least 2 characters").max(100),
    facilityType: z.string().min(2, "Facility Type must be at least 2 characters").max(50),
    description: z.string().max(500, "Description cannot exceed 500 characters").optional().default(""),
    countryCode: z.string().min(2, "Country Code must be at least 2 characters").max(10),
    provinceCode: z.string().min(2, "Province Code must be at least 2 characters").max(10),
    regionCode: z.string().min(2, "Region Code must be at least 2 characters").max(10),
    districtCode: z.string().min(2, "District Code must be at least 2 characters").max(10),
    subDistrictCode: z.string().min(2, "Sub District Code must be at least 2 characters").max(10),
    lattLong: z
        .string()
        .regex(
            /^[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?),\s*[-+]?(180(\.0+)?|((1[0-7]\d)|([1-9]?\d))(\.\d+)?)$/,
            "Enter a valid latitude,longitude format (e.g., 40.7128,-74.0060)"
        )
        .optional()
        .default(""),
});

const requiredFields = [
    "facilityCode",
    "facilityName",
    "facilityType",
    "countryCode",
    "provinceCode",
    "regionCode",
    "districtCode",
    "subDistrictCode",
];

export function FacilityCreatePage({facility, onClose}) {
    const {keycloak} = useKeycloak();
    const {toast} = useToast();
    const [isFirstDeleteModalOpen, setIsFirstDeleteModalOpen] = useState(false);

    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: {
            facilityCode: facility?.facilityCode || "",
            facilityName: facility?.facilityName || "",
            facilityType: facility?.facilityType || "",
            description: facility?.description || "",
            countryCode: facility?.countryCode || "",
            provinceCode: facility?.provinceCode || "",
            regionCode: facility?.regionCode || "",
            districtCode: facility?.districtCode || "",
            subDistrictCode: facility?.subDistrictCode || "",
            lattLong: facility?.lattLong || "",
        },
    });

    async function onSubmit(values) {
        try {
            if (!facility) {
                await createFacility(values, keycloak.token);
                toast({
                    title: "Facility Created",
                    description: "Facility created successfully!",
                    className: "bg-green-300 text-black",
                });
            } else {
                await updateFacility(facility.facilityId, values, keycloak.token);
                toast({
                    title: "Facility Updated",
                    description: "Facility updated successfully!",
                    className: "bg-green-300 text-black",
                });
            }
            onClose();
        } catch (error) {
            console.error("Error in facility operation:", error);
            toast({
                variant: "destructive",
                title: facility ? "Facility update failed" : "Facility creation failed",
                description: error.message || "An error occurred",
            });
        }
    }

    async function onSubmitDeleteFacility() {

        if (facility.dataFeeds.length > 0) {
            toast({
                variant: "destructive",
                title: "Facility deletion failed",
                description: "Cannot delete facility as there are associated data feeds. Please delete data feeds first.",
            });
            setIsFirstDeleteModalOpen(false);
            return;
        }

        try {
            await deleteFacility(facility.facilityId, keycloak.token);
            toast({
                title: "Facility Deleted",
                description: "Facility deleted successfully!",
                className: "bg-green-300 text-black",
            });
            onClose();
        } catch (error) {
            console.error("Error deleting facility:", error);
            toast({
                variant: "destructive",
                title: "Facility deletion failed",
                description: error.message || "An error occurred",
            });
        } finally {
            setIsFirstDeleteModalOpen(false);
        }
    }

    return (
        <div className="px-5 pt-2 pb-5">
            {facility && (
                <div className="pb-5">
                    <Dialog open={isFirstDeleteModalOpen} onOpenChange={setIsFirstDeleteModalOpen}>
                        <DialogTrigger asChild>
                            <Button className="bg-red-600">Delete</Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md bg-white">
                            <DialogHeader>
                                <DialogTitle>Delete Facility</DialogTitle>
                                <DialogDescription>
                                    Are you sure you want to delete this facility? This action cannot be undone.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter className="sm:justify-start">
                                <DialogClose asChild>
                                    <Button type="button" variant="secondary">Cancel</Button>
                                </DialogClose>
                                <Button type="button" variant="destructive" onClick={onSubmitDeleteFacility}>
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
                        <h3 className="text-lg font-semibold text-gray-700">Facility Information</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="facilityCode"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Facility Code
                                            {requiredFields.includes("facilityCode") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormControl>
                                            <Input placeholder="Facility Code" className="bg-gray-100" {...field} />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="facilityName"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Facility Name
                                            {requiredFields.includes("facilityName") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormControl>
                                            <Input placeholder="Facility Name" className="bg-gray-100" {...field} />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="facilityType"
                                render={({field}) => (
                                    <FormItem className="md:col-span-2">
                                        <FormLabel className="text-gray-700">
                                            Facility Type
                                            {requiredFields.includes("facilityType") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormControl>
                                            <Input placeholder="Facility Type" className="bg-gray-100" {...field} />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="description"
                                render={({field}) => (
                                    <FormItem className="md:col-span-2">
                                        <FormLabel className="text-gray-700">
                                            Description
                                            {requiredFields.includes("description") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormControl>
                                            <Input placeholder="Description" className="bg-gray-100" {...field} />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                        </div>
                    </div>
                    <hr className="border-gray-300 my-6"/>
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-gray-700">Geographic Codes</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="countryCode"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Country Code
                                            {requiredFields.includes("countryCode") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormControl>
                                            <Input placeholder="Country Code" className="bg-gray-100" {...field} />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="provinceCode"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Province Code
                                            {requiredFields.includes("provinceCode") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormControl>
                                            <Input placeholder="Province Code" className="bg-gray-100" {...field} />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="regionCode"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Region Code
                                            {requiredFields.includes("regionCode") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormControl>
                                            <Input placeholder="Region Code" className="bg-gray-100" {...field} />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="districtCode"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            District Code
                                            {requiredFields.includes("districtCode") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormControl>
                                            <Input placeholder="District Code" className="bg-gray-100" {...field} />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="subDistrictCode"
                                render={({field}) => (
                                    <FormItem className="md:col-span-2">
                                        <FormLabel className="text-gray-700">
                                            Sub District Code
                                            {requiredFields.includes("subDistrictCode") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormControl>
                                            <Input placeholder="Sub District Code" className="bg-gray-100" {...field} />
                                        </FormControl>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                        </div>
                    </div>
                    <hr className="border-gray-300 my-6"/>
                    <div className="space-y-4">
                        <h3 className="text-lg font-semibold text-gray-700">Location Coordinates</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="lattLong"
                                render={({field}) => (
                                    <FormItem className="md:col-span-2">
                                        <FormLabel className="text-gray-700">
                                            Longitude & Latitude
                                            {requiredFields.includes("lattLong") && (
                                                <span className="text-black-500 ml-1">*</span>
                                            )}
                                        </FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="e.g., 40.7128,-74.0060"
                                                className="bg-gray-100"
                                                {...field}
                                            />
                                        </FormControl>
                                        <FormDescription>
                                            Enter coordinates in the format: latitude,longitude
                                        </FormDescription>
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                        </div>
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
                            {facility ? "Update" : "Create"}
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}