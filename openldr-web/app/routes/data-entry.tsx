import {Card, CardContent, CardDescription, CardHeader, CardTitle} from "~/components/ui/card";
import React from "react";
import {useToast} from "~/hooks/use-toast";
import {useLocation, useNavigate} from "react-router";
import {useForm} from "react-hook-form";
import {zodResolver} from "@hookform/resolvers/zod";
import {z} from "zod";
import {getAllFacilities} from "~/restClients/facilityRestClient";
import {manualDataEntry} from "~/restClients/dataProcessingRestClient";
import {Button} from "~/components/ui/button";
import {Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage} from "~/components/ui/form";
import {Input} from "~/components/ui/input";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "~/components/ui/select";
import {Popover, PopoverContent, PopoverTrigger} from "~/components/ui/popover";
import {Calendar} from "~/components/ui/calendar";
import {format} from "date-fns";
import {jwtDecode} from "jwt-decode";
import {useKeycloak} from '@react-keycloak/web';
import {useEffect, useState} from "react";

const formSchema = z.object({
    facilityId: z
        .string()
        .min(1, "Facility selection is required")
        .regex(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
            "Facility ID must be a valid UUID"
        ),
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    dob: z.date().refine((val) => val instanceof Date && !isNaN(val), {
        message: "Invalid date of birth",
    }),
    sex: z.enum(["Male", "Female", "Other"], {
        required_error: "Please select a sex",
    }),
    patientId: z.string().min(1, "Patient ID is required"),
    specimenDate: z.date().refine((val) => val instanceof Date && !isNaN(val), {
        message: "Invalid specimen date",
    }),
    orderProvider: z.string().min(2, "Order provider must be at least 2 characters"),
    labFacilityCode: z.string().min(1, "Lab facility code is required"),
    panelCode: z.string().min(1, "Panel code is required"),
    panelDescription: z.string().optional(),
    requestId: z.string().min(1, "Request ID is required"),
    observationCode: z.string().min(2, "Observation code must be at least 2 characters"),
    observationDescription: z.string().optional(),
    interpretation: z.string().optional(),
    results: z.string().min(1, "Results are required"),
    resultsDate: z.date().refine((val) => val instanceof Date && !isNaN(val), {
        message: "Invalid results date",
    }),
    resultUnits: z.string().min(1, "Result units are required"),
    referenceRange: z.string().optional(),
});

export default function DataEntryPage() {
    const {keycloak} = useKeycloak();
    const [loading, setLoading] = useState(true);
    const [facilities, setFacilities] = useState([]);
    const [error, setError] = useState(null);
    
    useEffect(() => {
        if (keycloak.authenticated && keycloak.token) {
            loadFacilities();
        }
    }, [keycloak.authenticated, keycloak.token]);
    
    const loadFacilities = async () => {
        try {
            setLoading(true);
            setError(null);
            const facilitiesData = await getAllFacilities(keycloak.token);
            setFacilities(facilitiesData);
        } catch (error) {
            console.error("Facilities load error:", error);
            setError(error.message || "Failed to fetch facilities");
        } finally {
            setLoading(false);
        }
    };
    
    const userId = keycloak.token ? jwtDecode(keycloak.token)['sub'] : '';
    const {toast} = useToast();
    const location = useLocation();
    const navigate = useNavigate();

    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: {
            facilityId: location.state?.facilityId || "",
            firstName: location.state?.firstName || "",
            lastName: location.state?.lastName || "",
            dob: location.state?.dob ? new Date(location.state.dob) : null,
            sex: location.state?.sex || "",
            patientId: location.state?.patientId || "",
            specimenDate: location.state?.specimenDate ? new Date(location.state.specimenDate) : null,
            orderProvider: location.state?.orderProvider || "",
            labFacilityCode: location.state?.labFacilityCode || "",
            panelCode: location.state?.panelCode || "",
            panelDescription: location.state?.panelDescription || "",
            requestId: location.state?.requestId || "",
            observationCode: location.state?.observationCode || "",
            observationDescription: location.state?.observationDescription || "",
            results: location.state?.results || "",
            resultsDate: location.state?.resultsDate ? new Date(location.state.resultsDate) : null,
            resultUnits: location.state?.resultUnits || "",
            interpretation: location.state?.interpretation || "",
            referenceRange: location.state?.referenceRange || "",
        },
    });

    async function onSubmit(values) {
        try {
            const {facilityId, dob, specimenDate, resultsDate, ...body} = values;
            const formattedValues = {
                ...body,
                dob: dob ? format(dob, "yyyy-MM-dd") : "",
                specimenDate: specimenDate ? format(specimenDate, "yyyy-MM-dd") : "",
                resultsDate: resultsDate ? format(resultsDate, "yyyy-MM-dd") : "",
            };
            await manualDataEntry(formattedValues, facilityId, userId, keycloak.token);
            toast({
                title: "Data Entry Saved",
                description: "Data entry saved successfully!",
                className: "bg-green-300 text-black",
            });
            form.reset({
                facilityId: "",
                firstName: "",
                lastName: "",
                dob: null,
                sex: "",
                patientId: "",
                specimenDate: null,
                orderProvider: "",
                labFacilityCode: "",
                panelCode: "",
                panelDescription: "",
                requestId: "",
                observationCode: "",
                observationDescription: "",
                results: "",
                resultsDate: null,
                resultUnits: "",
                interpretation: "",
                referenceRange: "",
            });
        } catch (error) {
            console.error("Error in data entry operation:", error);
            toast({
                variant: "destructive",
                title: "Data Entry failed",
                description: error.message || "An error occurred",
            });
        }
    }

    if (loading) {
        return <div className="w-full mx-auto p-4 text-center">Loading...</div>;
    }

    if (error) {
        return (
            <div className="w-full mx-auto p-4 text-center text-red-500">
                Error: {error}
            </div>
        );
    }

    return (
        <div className="w-full mx-auto p-4 bg-sidebar">
            <Card className="w-full h-full border border-gray-200 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-2xl font-semibold">Data Entry</CardTitle>
                    <CardDescription>Enter new patient and lab data</CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            <FormField
                                control={form.control}
                                name="facilityId"
                                render={({field}) => (
                                    <FormItem>
                                        <FormLabel className="text-gray-700">
                                            Facility
                                            <span className="text-red-500 ml-1">*</span>
                                        </FormLabel>
                                        <FormDescription>Select a facility</FormDescription>
                                        <Select
                                            onValueChange={field.onChange}
                                            value={field.value}
                                            key={field.value || 'facility-reset'}
                                        >
                                            <FormControl>
                                                <SelectTrigger className="bg-gray-100">
                                                    <SelectValue placeholder="Select a facility"/>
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
                                        <FormMessage className="text-red-500"/>
                                    </FormItem>
                                )}
                            />
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">Patient Information</h3>
                                <div className="space-y-4 mt-2">
                                    <div className="flex flex-row gap-4">
                                        <FormField
                                            control={form.control}
                                            name="firstName"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">First Name</FormLabel>
                                                    <FormDescription>Enter the patient's first name</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter first name" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="lastName"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Last Name</FormLabel>
                                                    <FormDescription>Enter the patient's last name</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter last name" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <div className="flex flex-row gap-4">
                                        <FormField
                                            control={form.control}
                                            name="dob"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Date of Birth</FormLabel>
                                                    <FormDescription>Enter the patient's date of birth</FormDescription>
                                                    <FormControl>
                                                        <Popover>
                                                            <PopoverTrigger asChild>
                                                                <Button
                                                                    variant="outline"
                                                                    className={`w-full justify-start text-left font-normal bg-gray-100 focus:ring-blue-500 ${
                                                                        !field.value && "text-muted-foreground"
                                                                    }`}
                                                                >
                                                                    {field.value ? (
                                                                        format(field.value, "PPP")
                                                                    ) : (
                                                                        <span>YYYY-MM-DD (e.g., 2025-01-01)</span>
                                                                    )}
                                                                </Button>
                                                            </PopoverTrigger>
                                                            <PopoverContent className="w-auto p-0">
                                                                <Calendar
                                                                    mode="single"
                                                                    selected={field.value}
                                                                    onSelect={field.onChange}
                                                                    captionLayout={"dropdown"}
                                                                    className="bg-white text-gray-900 rounded-md border border-gray-200"
                                                                    classNames={{
                                                                        day_selected: "bg-blue-100 text-gray-900",
                                                                        day_today: "bg-gray-100 text-gray-900",
                                                                        day: "hover:bg-gray-100 focus:bg-blue-100",
                                                                    }}
                                                                />
                                                            </PopoverContent>
                                                        </Popover>
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="sex"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Sex</FormLabel>
                                                    <FormDescription>Select the patient's sex</FormDescription>
                                                    <Select
                                                        onValueChange={field.onChange}
                                                        value={field.value}
                                                        key={field.value || 'sex-reset'}
                                                    >
                                                        <FormControl>
                                                            <SelectTrigger className="bg-gray-100">
                                                                <SelectValue placeholder="Select sex"/>
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            <SelectItem value="Male">Male</SelectItem>
                                                            <SelectItem value="Female">Female</SelectItem>
                                                            <SelectItem value="Other">Other</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <FormField
                                        control={form.control}
                                        name="patientId"
                                        render={({field}) => (
                                            <FormItem>
                                                <FormLabel className="text-gray-700">Patient ID</FormLabel>
                                                <FormDescription>Enter the patient's unique ID</FormDescription>
                                                <FormControl>
                                                    <Input className="bg-gray-100"
                                                           placeholder="Enter patient ID" {...field} />
                                                </FormControl>
                                                <FormMessage className="text-red-500"/>
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                            <hr className="my-4 border-gray-300"/>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">Lab Request Information</h3>
                                <div className="space-y-4 mt-2">
                                    <div className="flex flex-row gap-4">
                                        <FormField
                                            control={form.control}
                                            name="specimenDate"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Specimen Date</FormLabel>
                                                    <FormDescription>Enter the specimen date</FormDescription>
                                                    <FormControl>
                                                        <Popover>
                                                            <PopoverTrigger asChild>
                                                                <Button
                                                                    variant="outline"
                                                                    className={`w-full justify-start text-left font-normal bg-gray-100 focus:ring-blue-500 ${
                                                                        !field.value && "text-muted-foreground"
                                                                    }`}
                                                                >
                                                                    {field.value ? (
                                                                        format(field.value, "PPP")
                                                                    ) : (
                                                                        <span>YYYY-MM-DD (e.g., 2025-01-01)</span>
                                                                    )}
                                                                </Button>
                                                            </PopoverTrigger>
                                                            <PopoverContent className="w-auto p-0">
                                                                <Calendar
                                                                    mode="single"
                                                                    selected={field.value}
                                                                    onSelect={field.onChange}
                                                                    captionLayout={"dropdown"}
                                                                    className="bg-white text-gray-900 rounded-md border border-gray-200"
                                                                    classNames={{
                                                                        day_selected: "bg-blue-100 text-gray-900",
                                                                        day_today: "bg-gray-100 text-gray-900",
                                                                        day: "hover:bg-gray-100 focus:bg-blue-100",
                                                                    }}
                                                                />
                                                            </PopoverContent>
                                                        </Popover>
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="orderProvider"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Order Provider</FormLabel>
                                                    <FormDescription>Enter the ordering provider</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter order provider" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <div className="flex flex-row gap-4">
                                        <FormField
                                            control={form.control}
                                            name="labFacilityCode"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Lab Facility Code</FormLabel>
                                                    <FormDescription>Enter the lab facility code</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter lab facility code" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="panelCode"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Panel Code</FormLabel>
                                                    <FormDescription>Enter the panel code</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter panel code" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <div className="flex flex-row gap-4">
                                        <FormField
                                            control={form.control}
                                            name="panelDescription"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Panel Description</FormLabel>
                                                    <FormDescription>Enter the panel description
                                                        (optional)</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter panel description" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="requestId"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Request ID</FormLabel>
                                                    <FormDescription>Enter the request ID</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter request ID" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>
                            </div>
                            <hr className="my-4 border-gray-300"/>
                            <div>
                                <h3 className="text-lg font-semibold text-gray-900">Lab Results</h3>
                                <div className="space-y-4 mt-2">
                                    <div className="flex flex-row gap-4">
                                        <FormField
                                            control={form.control}
                                            name="observationCode"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Observation Code</FormLabel>
                                                    <FormDescription>Enter the observation code</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter observation code" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="observationDescription"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Observation
                                                        Description</FormLabel>
                                                    <FormDescription>Enter the observation description
                                                        (optional)</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter observation description" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <div className="flex flex-row gap-4">
                                        <FormField
                                            control={form.control}
                                            name="results"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Results</FormLabel>
                                                    <FormDescription>Enter the lab results</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter results" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="resultUnits"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Result Units</FormLabel>
                                                    <FormDescription>Enter the result units</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter result units" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <div className="flex flex-row gap-4">
                                        <FormField
                                            control={form.control}
                                            name="resultsDate"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Results Date</FormLabel>
                                                    <FormDescription>Enter the results date</FormDescription>
                                                    <FormControl>
                                                        <Popover>
                                                            <PopoverTrigger asChild>
                                                                <Button
                                                                    variant="outline"
                                                                    className={`w-full justify-start text-left font-normal bg-gray-100 focus:ring-blue-500 ${
                                                                        !field.value && "text-muted-foreground"
                                                                    }`}
                                                                >
                                                                    {field.value ? (
                                                                        format(field.value, "PPP")
                                                                    ) : (
                                                                        <span>YYYY-MM-DD (e.g., 2025-01-01)</span>
                                                                    )}
                                                                </Button>
                                                            </PopoverTrigger>
                                                            <PopoverContent className="w-auto p-0">
                                                                <Calendar
                                                                    mode="single"
                                                                    selected={field.value}
                                                                    onSelect={field.onChange}
                                                                    captionLayout={"dropdown"}
                                                                    className="bg-white text-gray-900 rounded-md border border-gray-200"
                                                                    classNames={{
                                                                        day_selected: "bg-blue-100 text-gray-900",
                                                                        day_today: "bg-gray-100 text-gray-900",
                                                                        day: "hover:bg-gray-100 focus:bg-blue-100",
                                                                    }}
                                                                />
                                                            </PopoverContent>
                                                        </Popover>
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="interpretation"
                                            render={({field}) => (
                                                <FormItem className="flex-1">
                                                    <FormLabel className="text-gray-700">Interpretation</FormLabel>
                                                    <FormDescription>Enter the interpretation
                                                        (optional)</FormDescription>
                                                    <FormControl>
                                                        <Input className="bg-gray-100"
                                                               placeholder="Enter interpretation" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="text-red-500"/>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <FormField
                                        control={form.control}
                                        name="referenceRange"
                                        render={({field}) => (
                                            <FormItem>
                                                <FormLabel className="text-gray-700">Reference Range</FormLabel>
                                                <FormDescription>Enter the reference range (optional)</FormDescription>
                                                <FormControl>
                                                    <Input className="bg-gray-100"
                                                           placeholder="Enter reference range" {...field} />
                                                </FormControl>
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
                                        form.reset({
                                            facilityId: "",
                                            firstName: "",
                                            lastName: "",
                                            dob: undefined,
                                            sex: "",
                                            patientId: "",
                                            specimenDate: undefined,
                                            orderProvider: "",
                                            labFacilityCode: "",
                                            panelCode: "",
                                            panelDescription: "",
                                            requestId: "",
                                            observationCode: "",
                                            observationDescription: "",
                                            results: "",
                                            resultsDate: undefined,
                                            resultUnits: "",
                                            interpretation: "",
                                            referenceRange: "",
                                        });
                                    }}
                                >
                                    Clear
                                </Button>
                                <Button
                                    className="bg-blue-600 hover:bg-blue-400"
                                    type="submit"
                                >
                                    Save
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}