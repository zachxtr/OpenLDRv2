import React, {useEffect, useState} from "react";
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from "~/components/ui/table";
import {flexRender, getCoreRowModel, getPaginationRowModel, useReactTable} from "@tanstack/react-table";
import {Check, Loader2, MoreHorizontal, Plus, Trash2, X} from "lucide-react";
import {Button} from "~/components/ui/button";
import {deleteProject, getAllProjects} from "~/restClients/projectRestClient";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "~/components/ui/dialog";
import {ProjectCreatePage} from "~/routes/projects/projects-create";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger
} from "~/components/ui/dropdown-menu";
import {useToast} from "~/hooks/use-toast";
import {useKeycloak} from '@react-keycloak/web';
import {CardFooter} from "~/components/ui/card";

export const columns = [
    {
        accessorKey: "projectName",
        header: "Project Name",
    },
    {
        accessorKey: "description",
        header: "Description",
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
        ),
    },
    {
        id: "actions",
        size: 40,
        maxSize: 40,
        cell: ({row, table}) => {
            const project = row.original;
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
                                    const {setIsDeleteModalOpen, setProjectIdToDelete} = table.options.meta;
                                    setIsDeleteModalOpen(true);
                                    setProjectIdToDelete(project.projectId);
                                }}
                                className="text-red-500"
                            >
                                Delete Project <Trash2/>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            );
        },
    }
];

export default function ProjectViewPage() {
    const {keycloak} = useKeycloak();
    const {toast} = useToast();

    const [dataState, setDataState] = useState({
        projects: [],
        loading: true
    });
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedProject, setSelectedProject] = useState(null);

    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [projectIdToDelete, setProjectIdToDelete] = useState(null);

    async function fetchData() {
        try {
            const projects = await getAllProjects(keycloak.token);
            setDataState({
                projects,
                loading: false,
            });
        } catch (error) {
            console.error("Fetch error:", error);
            setDataState({
                projects: [],
                loading: false,
            });
        }
    }

    useEffect(() => {
        if (keycloak.authenticated && keycloak.token) {
            fetchData();
        }
    }, [keycloak.authenticated, keycloak.token]);

    const table = useReactTable({
        data: dataState.projects,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        meta: {
            setIsDeleteModalOpen,
            setProjectIdToDelete
        }
    });

    const openModal = (project = null) => {
        setSelectedProject(project);
        setIsCreateModalOpen(true);
    };

    const closeModal = () => {
        setIsCreateModalOpen(false);
        setSelectedProject(null);

        fetchData();
    };

    async function onSubmitDeleteProject() {
        try {
            await deleteProject(projectIdToDelete, keycloak.token);
            toast({
                title: "Project Deleted",
                description: "Project deleted successfully!",
                className: "bg-green-300 text-black",
            });
            
            // Reload the projects list to reflect the deletion
            await fetchData();
        } catch (error) {
            console.error("Error deleting project:", error);
            toast({
                variant: "destructive",
                title: "Project deletion failed",
                description: error.message || "An error occurred",
            });
        }

        setIsDeleteModalOpen(false);
        setProjectIdToDelete(null);
        fetchData();
    }

    return (
        <div>
            {dataState.loading ? (
                <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-gray-500"/>
                    <span className="ml-2 text-gray-500 text-lg">Loading projects...</span>
                </div>
            ) : dataState.projects.length === 0 ? (
                <div>
                    <div className="pb-5 flex justify-end">
                        <Button className="bg-blue-600" onClick={() => {
                            openModal()
                        }}>
                            Create New <Plus/>
                        </Button>
                    </div>
                    <div className="text-gray-500 text-center py-8 text-lg">No projects found.</div>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <div className="pb-5 flex justify-end">
                        <Button className="bg-blue-600" onClick={() => {
                            openModal()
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
                                            onClick={() => openModal(row.original)}
                                            className="hover:bg-gray-50 transition-colors border-b border-gray-200 last:border-b-0 cursor-pointer"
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
                <DialogContent className="sm:max-w-[800px] bg-white p-6 m-6 rounded-lg">
                    <DialogHeader>
                        <DialogTitle>{selectedProject ? "Edit Project" : "Create Project"}</DialogTitle>
                        <DialogDescription>
                            {selectedProject ? "Update the project details below." : "Enter the details for the new project."}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="max-h-[60vh] overflow-y-auto">
                        <ProjectCreatePage project={selectedProject}
                                           onClose={closeModal}/>
                    </div>
                </DialogContent>
            </Dialog>
            <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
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
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={async () => {
                                await onSubmitDeleteProject();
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