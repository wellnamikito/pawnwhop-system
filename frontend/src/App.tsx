import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { AppLayout } from "@/components/AppLayout";
import { RequireAuth, RequirePermission } from "@/components/ProtectedRoute";

import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import PlaceholderPage from "@/pages/PlaceholderPage";
import LoansPage from "@/pages/LoansPage";
import ClientsPage from "@/pages/ClientsPage";
import ClientCorrectionsPage from "@/pages/ClientCorrectionsPage";
import DataArchitecturePage from "@/pages/DataArchitecturePage";
import PawnshopsPage from "@/pages/PawnshopsPage"
import OwnerPage from "@/pages/OwnersPage"
import DictionariesPage from "@/pages/DictionariesPage"
import ReportPage from "@/pages/ReportsPage"
import EmployeesPage from "@/pages/EmployeesPage"
import AccessScopesPage from "@/pages/AccessScopesPage";
import RecordDetailPage from "@/pages/RecordDetailPage";
import NotFoundPage from "@/pages/NotFoundPage";

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route
                        path="/login"
                        element={<LoginPage />}
                    />

                    <Route
                        path="/"
                        element={
                            <RequireAuth>
                                <AppLayout />
                            </RequireAuth>
                        }
                    >
                        <Route
                            index
                            element={<DashboardPage />}
                        />

                        <Route
                            path="loans"
                            element={
                                <RequirePermission resource="loans">
                                    <LoansPage />
                                </RequirePermission>
                            }
                        />

                        <Route
                            path="clients"
                            element={
                                <RequirePermission resource="clients">
                                    <ClientsPage />
                                </RequirePermission>
                            }
                        />

                        <Route
                            path="clients/corrections"
                            element={
                                <RequirePermission resource="clients">
                                    <ClientCorrectionsPage />
                                </RequirePermission>
                            }
                        />

                        <Route
                            path="pawnshops"
                            element={
                                <RequirePermission resource="pawnshops">
                                    <PawnshopsPage />
                                </RequirePermission>
                            }
                        />

                        <Route
                            path="owners"
                            element={
                                <RequirePermission resource="owners">
                                    <OwnerPage />
                                </RequirePermission>
                            }
                        />

                        <Route
                            path="employees"
                            element={
                                <RequirePermission resource="employees">
                                    <EmployeesPage />
                                </RequirePermission>
                            }
                        />

                        <Route
                            path="access-scopes"
                            element={
                                <RequirePermission resource="accessScopes">
                                    <AccessScopesPage />
                                </RequirePermission>
                            }
                        />

                        <Route
                            path="records/:kind/:id"
                            element={<RecordDetailPage />}
                        />

                        <Route
                            path="dictionaries"
                            element={
                                <RequirePermission resource="dictionaries">
                                    <DictionariesPage />
                                </RequirePermission>
                            }
                        />

                        <Route
                            path="reports"
                            element={
                                <RequirePermission resource="reports">
                                    <ReportPage />
                                </RequirePermission>
                            }
                        />

                        <Route
                            path="data-architecture"
                            element={
                                <RequirePermission resource="dataArchitecture">
                                    <DataArchitecturePage />
                                </RequirePermission>
                            }
                        />
                        <Route path="*" element={<NotFoundPage />} />
                    </Route>
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
