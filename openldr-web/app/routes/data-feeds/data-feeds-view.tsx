import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "~/components/ui/card";
import React, {useState, useEffect} from "react";
import {deleteDataFeed, getAllDataFeeds, getClientDetails, resetClientDetails} from "~/restClients/dataFeedRestClient";
import {useNavigate} from "react-router";
import {flexRender, getCoreRowModel, getPaginationRowModel, useReactTable} from "@tanstack/react-table";
import {Check, Loader2, MoreHorizontal, Plus, Trash2, X} from "lucide-react";
import {Button} from "~/components/ui/button";
import {routes} from "~/routes";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "~/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "~/components/ui/dropdown-menu";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "~/components/ui/dialog";
import {useToast} from "~/hooks/use-toast";
import {useKeycloak} from '@react-keycloak/web';

const columns = [
    {
        accessorKey: "dataFeedName",
        header: "Data Feed Name",
    },
    {
        accessorKey: "facility.facilityName",
        header: "Facility Name",
    },
    {
        accessorKey: "schemaPlugin.pluginName",
        header: "Schema Plugin",
        id: "schemaPlugin",
        cell: ({row}) => {
            const value = row.original?.schemaPlugin?.pluginName;
            return (
                <div className="flex items-center">
                    {value == null ? "-" : value}
                </div>
            );
        },
    },
    {
        accessorKey: "mapperPlugin.pluginName",
        header: "Mapper Plugin",
        id: "mapperPlugin",
        cell: ({row}) => {
            const value = row.original?.mapperPlugin?.pluginName;
            return (
                <div className="flex items-center">
                    {value == null ? "-" : value}
                </div>
            );
        },
    },
    {
        accessorKey: "recipientPlugin.pluginName",
        header: "Recipient Plugin",
        id: "recipientPlugin",
        cell: ({row}) => {
            const value = row.original?.recipientPlugin?.pluginName;
            return (
                <div className="flex items-center">
                    {value == null ? "-" : value}
                </div>
            );
        },
    },
    {
        accessorKey: "Project.projectName",
        header: "Project Name",
    },
    {
        accessorKey: "UseCase.useCaseName",
        header: "UseCase Name",
    },
    {
        accessorKey: "isEnabled",
        header: "Enabled",
        cell: ({row}) => (
            <div className="flex items-center">
                {row.getValue("isEnabled") ? (
                    <Check className="h-5 w-5 text-green-500"/>
                ) : (
                    <X className="h-5 w-5 text-red-500"/>
                )}
            </div>
        )
    },
    {
        accessorKey: "isProtected",
        header: "Protected",
        cell: ({row}) => (
            <div className="flex items-center">
                {row.getValue("isProtected") ? (
                    <Check className="h-5 w-5 text-green-500"/>
                ) : (
                    <X className="h-5 w-5 text-red-500"/>
                )}
            </div>
        )
    },
    {
        id: "actions",
        size: 40,
        maxSize: 40,
        cell: ({row, table}) => {
            const dataFeed = row.original;
            return (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal/>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        {!row.original.isProtected
                            && <div>
                            <DropdownMenuItem
                              onClick={async (e) => {
                                  e.stopPropagation();
                                  const {onViewClientDetails} = table.options.meta;
                                  await onViewClientDetails(dataFeed.dataFeedId);
                              }}
                            >
                              Client Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={async (e) => {
                                  e.stopPropagation();
                                  const {onResetClientDetails} = table.options.meta;
                                  await onResetClientDetails(dataFeed.dataFeedId)
                              }}
                              className={"text-red-500"}
                            >
                              Reset Client Details
                            </DropdownMenuItem>
                            <DropdownMenuSeparator/>
                          </div>
                        }
                        <DropdownMenuItem
                            onClick={async (e) => {
                                e.stopPropagation();
                                const {setIsDeleteModalOpen, setDataFeedIdToDelete} = table.options.meta;
                                setIsDeleteModalOpen(true);
                                setDataFeedIdToDelete(dataFeed.dataFeedId);
                            }}
                            className={row.original.isProtected
                                ? "text-muted-foreground"
                                : "text-red-500"
                            }
                            disabled={row.original.isProtected}
                        >
                            Delete Data Feed <Trash2/>
                            {row.original.isProtected && <span className="ml-2 text-xs">(Protected)</span>}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            );
        },
    },
];

export default function DataFeedViewPage() {
    const {keycloak} = useKeycloak();
    const [loading, setLoading] = useState(true);
    const [dataFeeds, setDataFeeds] = useState([]);

    useEffect(() => {
        if (keycloak.authenticated && keycloak.token) {
            loadDataFeeds();
        }
    }, [keycloak.authenticated, keycloak.token]);

    const loadDataFeeds = async () => {
        try {
            setLoading(true);
            const dataFeedsData = await getAllDataFeeds(keycloak.token);
            setDataFeeds(dataFeedsData);
        } catch (error) {
            console.error("Data feeds load error:", error);
        } finally {
            setLoading(false);
        }
    };

    const navigate = useNavigate();
    const {toast} = useToast();

    const [isClientDetailModalOpen, setIsClientDetailModalOpen] = useState(false);
    const [clientDetails, setClientDetails] = useState(null);
    // const [isSecretVisible, setIsSecretVisible] = useState(false);

    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [dataFeedIdToDelete, setDataFeedIdToDelete] = useState(null);

    async function onViewClientDetails(dataFeedId) {
        try {
            const clientDetails = await getClientDetails(dataFeedId, keycloak.token);
            setClientDetails(clientDetails);
            setIsClientDetailModalOpen(true);
        } catch (error) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Failed to load client details: " + (error.message || "Unknown error"),
            });
        }
    };

    async function onResetClientDetails(dataFeedId) {
        try {
            const newClientDetails = await resetClientDetails(dataFeedId, keycloak.token);
            setClientDetails(newClientDetails);
            setIsClientDetailModalOpen(true);
            toast({
                title: "Client Details Reset",
                description: "Client details have been reset successfully!",
                className: "bg-green-300 text-black",
            });
        } catch (error) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Failed to reset client details: " + (error.message || "Unknown error"),
            });
        }
    };

    async function onSubmitDeleteDataFeed() {
        try {
            await deleteDataFeed(dataFeedIdToDelete, keycloak.token);
            toast({
                title: "Data Feed Deleted",
                description: "Data feed deleted successfully!",
                className: "bg-green-300 text-black",
            });

            // Reload the data feeds list to reflect the deletion
            await loadDataFeeds();

        } catch (error) {
            console.error("Error deleting data feed:", error);
            toast({
                variant: "destructive",
                title: "Data Feed deletion failed",
                description: error.message || "An error occurred",
            });

        }

        setIsDeleteModalOpen(false);
        setDataFeedIdToDelete(null);
        setTimeout(() => navigate(routes['data-feeds']), 500);
    }

    const table = useReactTable({
        data: dataFeeds,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        meta: {
            onViewClientDetails,
            onResetClientDetails,
            setIsDeleteModalOpen,
            setDataFeedIdToDelete
        }
    });

    // const copyToClipboard = (text) => {
    //     navigator.clipboard.writeText(text);
    //     Optionally, add a toast notification here if you have one set up in your app
    // };

    return (
        <div className="w-full mx-auto p-4 bg-sidebar">
            <Card className="w-full h-full border border-gray-200 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-2xl font-semibold">Data Feeds</CardTitle>
                    <CardDescription>View all data feeds</CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin text-gray-500"/>
                            <span className="ml-2 text-gray-500 text-lg">Loading data feeds...</span>
                        </div>
                    ) : dataFeeds.length === 0 ? (
                        <div className="text-gray-500 text-center py-8 text-lg">
                            No data feeds found.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <div className="pt-5 pb-5">
                                <Button className="bg-blue-600 ml-auto" onClick={() => {
                                    navigate(routes['data-feeds-create']);
                                }}>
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
                                                    onClick={() => {
                                                        navigate(routes['data-feeds-create'], {state: row.original});
                                                    }}
                                                    className="hover:bg-gray-50 transition-colors border-b border-gray-200 last:border-b-0"
                                                >
                                                    {row.getVisibleCells().map((cell) => (
                                                        <TableCell key={cell.id}
                                                                   className="px-6 py-4 text-sm text-gray-700">
                                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                                        </TableCell>
                                                    ))}
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={columns.length}
                                                           className="h-24 text-center text-gray-500">
                                                    No results.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    )}
                </CardContent>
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
            </Card>
            <Dialog open={isClientDetailModalOpen} onOpenChange={setIsClientDetailModalOpen}>
                <DialogContent className="sm:max-w-[800px] bg-white p-6 rounded-lg">
                    <DialogHeader>
                        <DialogTitle>Client Details</DialogTitle>
                        <DialogDescription>Details for the selected data feed</DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                        {clientDetails ? (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Client ID</label>
                                    <div className="mt-1 p-2 bg-gray-100 rounded-md">
                                        {clientDetails.clientId}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Client Secret</label>
                                    <div className="mt-1 flex items-center space-x-2">
                                        <div className="flex-1 p-2 bg-gray-100 rounded-md">
                                            {/*{isSecretVisible ? dialogContent.clientSecret : "••••••••"}*/}
                                            {clientDetails.clientSecret}
                                        </div>
                                        {/*<Button*/}
                                        {/*    className="bg-blue-600 ml-auto"*/}
                                        {/*    size="sm"*/}
                                        {/*    onClick={() => setIsSecretVisible(!isSecretVisible)}*/}
                                        {/*>*/}
                                        {/*    {isSecretVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}*/}
                                        {/*</Button>*/}
                                        {/*<Button*/}
                                        {/*    className="bg-blue-600 ml-auto"*/}
                                        {/*    size="sm"*/}
                                        {/*    onClick={() => copyToClipboard(dialogContent.clientSecret)}*/}
                                        {/*>*/}
                                        {/*    <Copy className="h-4 w-4" />*/}
                                        {/*</Button>*/}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="text-gray-500 text-center">
                                No details available.
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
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
                                await onSubmitDeleteDataFeed();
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