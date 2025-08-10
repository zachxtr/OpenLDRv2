import React, {useEffect, useState} from "react";
import {deletePlugin, getAllPlugins} from "~/restClients/pluginRestClient";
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
import {PluginCreatePage} from "~/routes/plugins/plugins-create";
import {MapperPluginCreatePage} from "~/routes/plugins/mapper-plugin-create";
import {CardFooter} from "~/components/ui/card";

export const columns = [
    {
        accessorKey: "pluginName",
        header: "Plugin Name",
    },
    {
        accessorKey: "pluginType",
        header: "Plugin Type",
    },
    {
        accessorKey: "pluginVersion",
        header: "Plugin Version",
    },
    {
        accessorKey: "securityLevel",
        header: "Security Level",
        cell: ({ row }) => {
            const securityLevel = row.original.securityLevel;
            const getSecurityLevelColor = (level) => {
                switch (level) {
                    case "high":
                        return "bg-green-500 text-white";
                    case "medium":
                        return "bg-yellow-500 text-white";
                    case "low":
                        return "bg-red-500 text-white";
                    default:
                        return "bg-gray-500 text-white";
                }
            };
            return (
                <span
                    className={`inline-block px-2 py-1 rounded-md ${getSecurityLevelColor(securityLevel)}`}
                >
                    {securityLevel}
                </span>
            );
        },
    },
    {
        id: "actions",
        size: 40,
        maxSize: 40,
        cell: ({row, table}) => {
            const plugin = row.original;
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
                                onClick={async (e) => {
                                    e.stopPropagation();
                                    const {setIsDeleteModalOpen, setPluginIdToDelete} = table.options.meta;
                                    setIsDeleteModalOpen(true);
                                    setPluginIdToDelete(plugin.pluginId);
                                }}
                                className="text-red-500"
                            >
                                Delete Plugin <Trash2 className="h-4 w-4 ml-2"/>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            );
        },
    },
];

export default function PluginViewPage() {
    const {keycloak} = useKeycloak();
    const {toast} = useToast();
    const [dataState, setDataState] = useState({
        plugins: [],
        loading: true,
    });
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedPlugin, setSelectedPlugin] = useState(null);
    const [isCreateMapperModalOpen, setIsCreateMapperModalOpen] = useState(false);
    const [selectedMapperPlugin, setSelectedMapperPlugin] = useState(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [pluginIdToDelete, setPluginIdToDelete] = useState(null);

    async function fetchData() {
        try {
            const plugins = await getAllPlugins(keycloak.token);
            setDataState({
                plugins,
                loading: false,
            });
        } catch (error) {
            console.error("Fetch error:", error);
            setDataState({
                plugins: [],
                loading: false,
            });
        }
    }

    useEffect(() => {
        if (keycloak.authenticated && keycloak.token) {
            fetchData();
        }
    }, [keycloak.authenticated, keycloak.token]);

    async function onSubmitDeletePlugin() {
        try {
            await deletePlugin(pluginIdToDelete, keycloak.token);
            toast({
                title: "Plugin Deleted",
                description: "Plugin deleted successfully!",
                className: "bg-green-300 text-black",
            });
        } catch (error) {
            console.error("Error deleting plugin:", error);
            toast({
                variant: "destructive",
                title: "Plugin deletion failed",
                description: error.message || "An error occurred",
            });
        }

        setIsDeleteModalOpen(false);
        setPluginIdToDelete(null);
        fetchData();
    }

    const table = useReactTable({
        data: dataState.plugins,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        meta: {
            setIsDeleteModalOpen,
            setPluginIdToDelete,
        },
    });

    const openModal = (plugin = null) => {
        setSelectedPlugin(plugin);
        setIsCreateModalOpen(true);
    };

    const closeModal = () => {
        setIsCreateModalOpen(false);
        setSelectedPlugin(null);
        fetchData();
    };

    const openMapperModal = (plugin = null) => {
        setSelectedMapperPlugin(plugin);
        setIsCreateMapperModalOpen(true);
    };

    const closeMapperModal = () => {
        setIsCreateMapperModalOpen(false);
        setSelectedMapperPlugin(null);
        fetchData();
    };

    return (
        <div>
            {dataState.loading ? (
                <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-gray-500"/>
                    <span className="ml-2 text-gray-500 text-lg">Loading plugins...</span>
                </div>
            ) : dataState.plugins.length === 0 ? (
                <div>
                    <div className="pb-5 flex justify-end">
                        <Button className="bg-blue-600" onClick={() => openModal()}>
                            Create New <Plus/>
                        </Button>
                    </div>
                    <div className="text-gray-500 text-center py-8 text-lg">No plugins found.</div>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <div className="flex flex-row justify-end">
                        <div className="pb-5 flex justify-end space-x-2">
                            <Button className="bg-blue-600" onClick={() => openModal()}>
                                Create New <Plus />
                            </Button>
                            <Button className="bg-blue-600" onClick={() => openMapperModal()}>
                                Create New Mapper <Plus />
                            </Button>
                        </div>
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
                                            onClick={() => {
                                                if (row.original.pluginType === 'mapper') {
                                                    openMapperModal(row.original)
                                                } else {
                                                    openModal(row.original)
                                                }
                                            }}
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
                        <DialogTitle>{selectedPlugin ? "Edit Plugin" : "Create Plugin"}</DialogTitle>
                        <DialogDescription>
                            {selectedPlugin ? "Update the plugin details below." : "Enter the details for the new plugin."}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="max-h-[60vh] overflow-y-auto">
                        <PluginCreatePage plugin={selectedPlugin}
                                          onClose={closeModal}/>
                    </div>
                </DialogContent>
            </Dialog>
            <Dialog open={isCreateMapperModalOpen} onOpenChange={setIsCreateMapperModalOpen}>
                <DialogContent className="sm:max-w-[800px] bg-white p-6 rounded-lg">
                    <DialogHeader>
                        <DialogTitle>{selectedPlugin ? "Edit Mapper Plugin" : "Create Mapper Plugin"}</DialogTitle>
                        <DialogDescription>
                            {selectedPlugin ? "Update mapper plugin details below." : "Enter details for the new mapper plugin."}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="max-h-[60vh] overflow-y-auto">
                        <MapperPluginCreatePage plugin={selectedMapperPlugin}
                                          onClose={closeMapperModal}/>
                    </div>
                </DialogContent>
            </Dialog>
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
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
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={async () => {
                                await onSubmitDeletePlugin();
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