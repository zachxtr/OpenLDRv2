import React, {useEffect, useState} from "react";
import {deleteFacility, getAllFacilities} from "~/restClients/facilityRestClient";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "~/components/ui/table";
import {flexRender, getCoreRowModel, getPaginationRowModel, useReactTable} from "@tanstack/react-table";
import {Loader2, MoreHorizontal, Plus, Trash2} from "lucide-react";
import {Button} from "~/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "~/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {useToast} from "~/hooks/use-toast";
import {useKeycloak} from '@react-keycloak/web';
import {FacilityCreatePage} from "~/routes/facilities/facilities-create";
import {CardFooter} from "~/components/ui/card";

export const columns = [
    {
        accessorKey: "facilityName",
        header: "Facility Name",
        cell: ({row}) => <div className="font-medium">{row.getValue("facilityName")}</div>,
    },
    {
        accessorKey: "facilityCode",
        header: "Code",
    },
    {
        accessorKey: "facilityType",
        header: "Type",
    },
    {
        accessorKey: "description",
        header: "Description",
    },
    {
        accessorKey: "countryCode",
        header: "Location",
        cell: ({row}) => (
            <div>
                {[
                    row.getValue("countryCode"),
                    row.original.provinceCode,
                    row.original.regionCode,
                    row.original.districtCode,
                    row.original.subDistrictCode,
                ]
                    .filter(Boolean)
                    .join(", ")}
            </div>
        ),
    },
    {
        accessorKey: "lattLong",
        header: "Coordinates",
    },
    {
        id: "actions",
        size: 40,
        maxSize: 40,
        cell: ({row, table}) => {
            const facility = row.original;
            return (
                <div className="flex justify-end">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4"/>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const {setIsFirstDeleteModalOpen, setFacilityIdToDelete} = table.options.meta;
                                    setIsFirstDeleteModalOpen(true);
                                    setFacilityIdToDelete(facility.facilityId);
                                }}
                                className="text-red-500"
                            >
                                Delete Facility <Trash2 className="h-4 w-4 ml-2"/>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            );
        },
    },
];

export default function FacilityViewPage() {
    const {keycloak} = useKeycloak();
    const {toast} = useToast();
    const [dataState, setDataState] = useState({
        facilities: [],
        loading: true,
    });
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedFacility, setSelectedFacility] = useState(null);
    const [isFirstDeleteModalOpen, setIsFirstDeleteModalOpen] = useState(false);
    const [isSecondDeleteModalOpen, setIsSecondDeleteModalOpen] = useState(false);
    const [facilityIdToDelete, setFacilityIdToDelete] = useState(null);

    async function fetchData() {
        try {
            const facilities = await getAllFacilities(keycloak.token);
            setDataState({
                facilities,
                loading: false,
            });
        } catch (error) {
            console.error("Fetch error:", error);
            setDataState({
                facilities: [],
                loading: false,
            });
        }
    }

    useEffect(() => {
        if (keycloak.authenticated && keycloak.token) {
            fetchData();
        }
    }, [keycloak.authenticated, keycloak.token]);

    async function onSubmitDeleteFacility() {
        const facility = dataState.facilities.find((f) => f.facilityId === facilityIdToDelete);

        if (facility.dataFeeds && facility.dataFeeds.length > 0) {
            toast({
                variant: "destructive",
                title: "Facility deletion failed",
                description: "Cannot delete facility as there are associated data feeds. Please delete data feeds first.",
            });
            setIsFirstDeleteModalOpen(false);
            setIsSecondDeleteModalOpen(false);
            setFacilityIdToDelete(null);
            return;
        }

        try {
            await deleteFacility(facilityIdToDelete, keycloak.token);
            toast({
                title: "Facility Deleted",
                description: "Facility deleted successfully!",
                className: "bg-green-300 text-black",
            });
            await fetchData();
        } catch (error) {
            console.error("Error deleting facility:", error);
            toast({
                variant: "destructive",
                title: "Facility deletion failed",
                description: error.message || "An error occurred",
            });
        } finally {
            setIsFirstDeleteModalOpen(false);
            setIsSecondDeleteModalOpen(false);
            setFacilityIdToDelete(null);
        }
    }

    const table = useReactTable({
        data: dataState.facilities,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        meta: {
            setIsFirstDeleteModalOpen,
            setFacilityIdToDelete,
        },
    });

    const openModal = (facility = null) => {
        setSelectedFacility(facility);
        setIsCreateModalOpen(true);
    };

    const closeModal = () => {
        setIsCreateModalOpen(false);
        setSelectedFacility(null);
        fetchData();
    };

    return (
        <div>
            {dataState.loading ? (
                <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-gray-500"/>
                    <span className="ml-2 text-gray-500 text-lg">Loading facilities...</span>
                </div>
            ) : dataState.facilities.length === 0 ? (
                <div>
                    <div className="pb-5 flex justify-end">
                        <Button className="bg-blue-600" onClick={() => openModal()}>
                            Create New <Plus/>
                        </Button>
                    </div>
                    <div className="text-gray-500 text-center py-8 text-lg">No facilities found.</div>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <div className="pb-5 flex justify-end">
                        <Button className="bg-blue-600" onClick={() => openModal()}>
                            Create New <Plus/>
                        </Button>
                    </div>
                    <div className="border border-gray-200 rounded-lg shadow-sm">
                        <Table>
                            <TableHeader>
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <TableRow key={headerGroup.id} className="bg-gray-50">
                                        {headerGroup.headers.map((header) => (
                                            <TableHead
                                                key={header.id}
                                                className="px-6 py-3 text-left text-sm font-semibold text-gray-900"
                                            >
                                                {header.isPlaceholder
                                                    ? null
                                                    : flexRender(header.column.columnDef.header, header.getContext())}
                                            </TableHead>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableHeader>
                            <TableBody>
                                {table.getRowModel().rows?.length ? (
                                    table.getRowModel().rows.map((row) => (
                                        <TableRow
                                            key={row.id}
                                            onClick={() => openModal(row.original)}
                                            className="hover:bg-gray-50 transition-colors border-b border-gray-200 last:border-b-0 cursor-pointer"
                                        >
                                            {row.getVisibleCells().map((cell) => (
                                                <TableCell key={cell.id} className="px-6 py-4 text-sm text-gray-700">
                                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={columns.length} className="h-24 text-center text-gray-500">
                                            No results.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    <CardFooter className="text-gray-500 justify-end">
                        <div className="flex items-center justify-end space-x-2 py-4">
                            <div className="flex-1 text-sm text-muted-foreground">
                                {table.getFilteredSelectedRowModel().rows.length} of{" "}
                                {table.getFilteredRowModel().rows.length} row(s) selected.
                            </div>
                            <div className="space-x-2">
                                <Button
                                    size="sm"
                                    onClick={() => table.previousPage()}
                                    disabled={!table.getCanPreviousPage()}
                                >
                                    Previous
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={() => table.nextPage()}
                                    disabled={!table.getCanNextPage()}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    </CardFooter>
                </div>
            )}
            <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogContent className="sm:max-w-[800px] bg-white p-6 rounded-lg">
                    <DialogHeader>
                        <DialogTitle>{selectedFacility ? "Edit Facility" : "Create Facility"}</DialogTitle>
                        <DialogDescription>
                            {selectedFacility ? "Update the facility details below." : "Enter the details for the new facility."}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="max-h-[60vh] overflow-y-auto">
                        <FacilityCreatePage facility={selectedFacility}
                                            onClose={closeModal}/>
                    </div>
                </DialogContent>
            </Dialog>
            <Dialog open={isFirstDeleteModalOpen} onOpenChange={setIsFirstDeleteModalOpen}>
                <DialogContent className="sm:max-w-md bg-white">
                    <DialogHeader>
                        <DialogTitle>Delete Facility</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete this facility? This action cannot be undone. Please confirm
                            to proceed.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="sm:justify-start">
                        <DialogClose asChild>
                            <Button type="button" variant="secondary">Cancel</Button>
                        </DialogClose>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => {
                                setIsFirstDeleteModalOpen(false);
                                setIsSecondDeleteModalOpen(true);
                            }}
                        >
                            Confirm
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={isSecondDeleteModalOpen} onOpenChange={setIsSecondDeleteModalOpen}>
                <DialogContent className="sm:max-w-md bg-white">
                    <DialogHeader>
                        <DialogTitle>Final Confirmation</DialogTitle>
                        <DialogDescription>
                            This is your final confirmation to delete the facility. This action is irreversible. Are you
                            absolutely certain?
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
                                await onSubmitDeleteFacility();
                            }}
                        >
                            Delete Permanently
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}