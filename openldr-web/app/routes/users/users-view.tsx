import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "~/components/ui/card";
import React, {useState, useEffect} from "react";
import {deleteUser, getAllUsers} from "~/restClients/userRestClient";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "~/components/ui/table";
import {flexRender, getCoreRowModel, getPaginationRowModel, useReactTable} from "@tanstack/react-table";
import {Loader2, MoreHorizontal, Plus, Trash2} from "lucide-react";
import {useNavigate} from "react-router";
import {routes} from "~/routes";
import {Button} from "~/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger
} from "~/components/ui/dropdown-menu";
import {useToast} from "~/hooks/use-toast";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "~/components/ui/dialog";
import {useKeycloak} from '@react-keycloak/web';

export const columns = [
    {
        accessorKey: "firstName",
        header: "First Name",
    },
    {
        accessorKey: "lastName",
        header: "Last Name",
    },
    {
        accessorKey: "email",
        header: "Email",
    },
    {
        accessorKey: "phoneNumber",
        header: "Phone",
    },
    {
        id: "actions",
        size: 40,
        maxSize: 40,
        cell: ({row, table}) => {
            const user = row.original;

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
                                    const {setIsDeleteModalOpen, setUserIdToDelete} = table.options.meta;
                                    setIsDeleteModalOpen(true);
                                    setUserIdToDelete(user.userId);
                                }}
                                className="text-red-500"
                            >
                                Delete User <Trash2/>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            );
        },
    }
];

export default function UserViewPage() {
    const {keycloak} = useKeycloak();
    const navigate = useNavigate();
    const {toast} = useToast();

    const [loading, setLoading] = useState(true);
    const [users, setUsers] = useState([]);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [userIdToDelete, setUserIdToDelete] = useState(null);

    useEffect(() => {
        if (keycloak.authenticated && keycloak.token) {
            loadUsers();
        }
    }, [keycloak.authenticated, keycloak.token]);

    const loadUsers = async () => {
        try {
            setLoading(true);
            const usersData = await getAllUsers(keycloak.token) || [];
            setUsers(usersData);
        } catch (error) {
            console.error("Users data load error:", error);
            // Handle token refresh if needed
            try {
                await keycloak.updateToken(30);
                // Could retry the API call here if needed
            } catch (refreshError) {
                console.error("Token refresh failed:", refreshError);
                keycloak.login();
            }
        } finally {
            setLoading(false);
        }
    };

    async function onSubmitDeleteUser() {
        try {
            await deleteUser(userIdToDelete, keycloak.token);
            
            toast({
                title: "User deleted successfully",
                description: "The user has been removed from the system.",
            });
            
            // Reload users after deletion
            await loadUsers();
            
        } catch (error) {
            console.error("Delete user error:", error);
            toast({
                title: "Delete failed",
                description: "There was an error deleting the user.",
                variant: "destructive",
            });
        }
        
        setIsDeleteModalOpen(false);
        setUserIdToDelete(null);
    }

    const table = useReactTable({
        data: users,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        meta: {
            setIsDeleteModalOpen,
            setUserIdToDelete
        }
    });

    return (
        <div className="w-full mx-auto p-4 bg-sidebar">
            <Card className="w-full h-full border border-gray-200 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-2xl font-semibold">Users</CardTitle>
                    <CardDescription>View all users</CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex items-center justify-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin text-gray-500"/>
                            <span className="ml-2 text-gray-500 text-lg">Loading users...</span>
                        </div>
                    ) : users.length === 0 ? (
                        <div className="text-gray-500 text-center py-8 text-lg">
                            No users found.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <div className="pt-5 pb-5">
                                <Button className="bg-blue-600 ml-auto" onClick={() => {
                                    navigate(routes['users-create'])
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
                                                        navigate(routes['users-create'], {state: row.original})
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
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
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