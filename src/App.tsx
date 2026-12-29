import { Suspense, lazy } from "react";
import { Outlet, Route, Routes } from "react-router";
import LandingLayout from "./components/layout/LandingLayout";
import PageLayout from "./components/layout/PageLayout";
import MainLayout from './components/layout/MainLayout';
import SmartHomeLayout from './components/layout/SmartHomeLayout';
import './App.css';
import PrivateRoute from "./components/common/PrivateRoute";
import LinearProgress from "./components/common/LinearProgress";
import { useAuth } from "./contexts/authContext";
import LoginModal from "./components/Auth/LoginModal";
import ModuleRoute from "./components/common/ModuleRoute";
import RoleRoute from "./components/common/RoleRoute";
import { SUPER_ADMIN_ROLES } from "./config/roleAccess";
import TenantSuspendedPage from "./components/TenantPage/TenantSuspendedPage";
import ModuleNotEnabledPage from "./components/TenantPage/ModuleNotEnabledPage";

// Lazy-loaded pages
const LandingPage = lazy(() => import("./components/LandingPage/LandingPage"));
const WishlistPage = lazy(() => import("./components/layout/Pages/WishlistPage"));
const LoginPage = lazy(() => import("./components/Auth/LoginPage"));
const SignUpPage = lazy(() => import("./components/Auth/SignUpPage"));
const AcceptInvitePage = lazy(() => import("./components/Auth/AcceptInvitePage"));
const MyTenantPage = lazy(() => import("./components/TenantPage"));
const TenantManagementPage = lazy(() => import("./components/TenantManagementPage"));
const EditUserPage = lazy(() => import("./components/Auth/EditUserPage"));
const UserManagementPage = lazy(() => import("./components/UserManagementPage"));
const ResetPasswordPage = lazy(() => import("./components/Auth/ResetPasswordPage"));
const DevicePage = lazy(() => import("./components/DevicePage"));
const ARDetectionPage = lazy(() => import("./components/ARDetectionPage"));
const ModelTrainingPage = lazy(() => import("./components/ModelTraining"));
const HydroponicDevicePage = lazy(() =>
  import("./components/HydroponicSystemPage").then((m) => ({
    default: m.HydroponicDevicePage,
  }))
);

const HydroponicSystemPage = lazy(() =>
  import("./components/HydroponicSystemPage").then((m) => ({
    default: m.HydroponicSystemPage,
  }))
);

const PlantBatchPage = lazy(() =>
  import("./components/HydroponicSystemPage/HydroponicPlantPage")
);

const SmartHomeView = lazy(() =>
  import("./components/HydroponicSystemPage/components/SmartHomeView")
);

const SmartHomeViewWithParam = lazy(() =>
  import("./components/HydroponicSystemPage/components/SmartHomeViewWithParam")
);

const ProductDetailPage = lazy(() => import("./components/layout/Pages/ProductDetailPage"));
const RoleAssignmentForm = lazy(() => import("./components/RoleAssignment"));
const SchedulerPage = lazy(() => import("./components/SchedulerPage"));
const PaymentManagementPage = lazy(() => import("./components/Payments").then(m => ({ default: m.PaymentManagementPage })));
const JackpotPage = lazy(() => import("./components/Jackpot").then(m => ({ default: m.JackpotPage })));
const CreateDrawPage = lazy(() => import("./components/Jackpot").then(m => ({ default: m.CreateDrawPage })));
const MigrationPage = lazy(() => import("./components/Migration").then(m => ({ default: m.MigrationPage })));
const MigrationWizardPage = lazy(() => import("./components/Migration").then(m => ({ default: m.MigrationWizardPage })));
const ProductManagementPage = lazy(() => import("./components/Product").then(m => ({ default: m.ProductManagementPage })));
const CmsPostManagementPage = lazy(() => import("./components/CMS").then(m => ({ default: m.CmsPostManagementPage })));
const CmsPostEditPage = lazy(() => import("./components/CMS").then(m => ({ default: m.CmsPostEditPage })));
const CmsPostCreatePage = lazy(() => import("./components/CMS").then(m => ({ default: m.CmsPostCreatePage })));
const CmsCategoryManagementPage = lazy(() => import("./components/CMS").then(m => ({ default: m.CmsCategoryManagementPage })));
const CmsTagManagementPage = lazy(() => import("./components/CMS").then(m => ({ default: m.CmsTagManagementPage })));
const CmsMediaManagementPage = lazy(() => import("./components/CMS").then(m => ({ default: m.CmsMediaManagementPage })));
const CmsMenuManagementPage = lazy(() => import("./components/CMS").then(m => ({ default: m.CmsMenuManagementPage })));
const CmsMenuBuilderPage = lazy(() => import("./components/CMS").then(m => ({ default: m.CmsMenuBuilderPage })));

const BilliardTablesPage = lazy(() => import("./components/billiard").then(m => ({ default: m.BilliardTablesPage })));
const BilliardSessionPage = lazy(() => import("./components/billiard").then(m => ({ default: m.BilliardSessionPage })));
const BilliardSessionsPage = lazy(() => import("./components/billiard").then(m => ({ default: m.BilliardSessionsPage })));
const BilliardReportsPage = lazy(() => import("./components/billiard").then(m => ({ default: m.BilliardReportsPage })));
const BilliardPricingRulesPage = lazy(() => import("./components/billiard").then(m => ({ default: m.BilliardPricingRulesPage })));
const BilliardPackagesPage = lazy(() => import("./components/billiard").then(m => ({ default: m.BilliardPackagesPage })));
const BilliardControllersPage = lazy(() => import("./components/billiard").then(m => ({ default: m.BilliardControllersPage })));
const BilliardShiftsPage = lazy(() => import("./components/billiard").then(m => ({ default: m.BilliardShiftsPage })));
const BilliardBankInboxPage = lazy(() => import("./components/billiard").then(m => ({ default: m.BilliardBankInboxPage })));
const BilliardBankAccountPage = lazy(() => import("./components/billiard").then(m => ({ default: m.BilliardBankAccountPage })));

function App() {
  const { showLoginModal, setShowLoginModal, tenantSuspended } = useAuth();

  // 403 "This tenant is suspended": session is already cleared, show the explanation instead of the app.
  if (tenantSuspended) return <TenantSuspendedPage />;

  return (
    <>
      <Suspense fallback={
        <LinearProgress
          position="absolute" // or 'fixed' if you want it on top of screen
          thickness="h-1"
          duration={3000} // adjust as needed
        />
      }>
        <Routes>
          {/* Public auth pages (LandingLayout) */}
          <Route element={<LandingLayout />}>
            <Route path="" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/sign-up" element={<SignUpPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
          </Route>


          {/* Public invitation page: outside every layout, no auth */}
          <Route path="/accept-invite" element={<AcceptInvitePage />} />

          {/* Public pages (PageLayout) */}
          <Route element={<PageLayout />}>
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route element={<ModuleRoute module="product" />}>
              <Route path="/products/:id" element={<PrivateRoute><ProductDetailPage /></PrivateRoute>} />
            </Route>
          </Route>


          {/* ✅ NEW — Smart Home view, own layout root, outside dashboard/MainLayout */}
          <Route element={<SmartHomeLayout />}>
            <Route element={<ModuleRoute module="hydro" />}>
              <Route
                path="/smart-home"
                element={
                  <PrivateRoute>
                    <SmartHomeView />
                  </PrivateRoute>
                }
              />
              <Route
                path="/smart-home/:deviceId"
                element={
                  <PrivateRoute>
                    <SmartHomeViewWithParam />
                  </PrivateRoute>
                }
              />
            </Route>
          </Route>

          {/* Dashboard / Admin routes (MainLayout) */}
          <Route element={<MainLayout />}>
            <Route element={<ModuleRoute module="android" />}>
              <Route
                path="/devices-controller"
                element={
                  <PrivateRoute>
                    <DevicePage />
                  </PrivateRoute>
                }
              />
            </Route>
            <Route
              path="/users"
              element={
                <PrivateRoute>
                  <RoleRoute permission="members.manage">
                    <UserManagementPage />
                  </RoleRoute>
                </PrivateRoute>
              }
            />
            <Route
              path="/users/:id/edit"
              element={
                <PrivateRoute>
                  <EditUserPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/tenant"
              element={
                <PrivateRoute>
                  <MyTenantPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/tenants"
              element={
                <PrivateRoute>
                  <RoleRoute roles={['super_admin']}>
                    <TenantManagementPage />
                  </RoleRoute>
                </PrivateRoute>
              }
            />
            <Route
              path="/module-not-enabled"
              element={
                <PrivateRoute>
                  <ModuleNotEnabledPage />
                </PrivateRoute>
              }
            />
            <Route
              path="/assignment-role"
              element={
                <PrivateRoute>
                  <RoleRoute permission="tenant.admin">
                    <RoleAssignmentForm />
                  </RoleRoute>
                </PrivateRoute>
              }
            />
            <Route element={<ModuleRoute module="product" />}>
              <Route
                path="/dashboard/products"
                element={
                  <PrivateRoute>
                    <ProductManagementPage />
                  </PrivateRoute>
                }
              />
            </Route>

            <Route element={<ModuleRoute module="cms" />}>
              <Route
                path="/dashboard/cms"
                element={
                  <PrivateRoute>
                    <CmsPostManagementPage />
                  </PrivateRoute>
                }
              />

              <Route
                path="/dashboard/cms/categories"
                element={
                  <PrivateRoute>
                    <CmsCategoryManagementPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/dashboard/cms/tags"
                element={
                  <PrivateRoute>
                    <CmsTagManagementPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/dashboard/cms/media"
                element={
                  <PrivateRoute>
                    <CmsMediaManagementPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/dashboard/cms/menus"
                element={
                  <PrivateRoute>
                    <CmsMenuManagementPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/dashboard/cms/menus/:id"
                element={
                  <PrivateRoute>
                    <CmsMenuBuilderPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/dashboard/cms/new"
                element={
                  <PrivateRoute>
                    <CmsPostCreatePage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/dashboard/cms/:id/edit"
                element={
                  <PrivateRoute>
                    <CmsPostEditPage />
                  </PrivateRoute>
                }
              />
            </Route>

            <Route element={<ModuleRoute module="payments" />}>
              <Route
                path="/payments"
                element={
                  <PrivateRoute>
                    <RoleRoute roles={SUPER_ADMIN_ROLES}>
                      <PaymentManagementPage />
                    </RoleRoute>
                  </PrivateRoute>
                }
              />
            </Route>
            <Route element={<ModuleRoute module="jackpot" />}>
              <Route
                path="/jackpot"
                element={
                  <PrivateRoute>
                    <JackpotPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/jackpot/create"
                element={
                  <PrivateRoute>
                    <RoleRoute roles={['super_admin']}>
                      <CreateDrawPage />
                    </RoleRoute>
                  </PrivateRoute>
                }
              />
            </Route>

            {/* Other dashboard features */}
            <Route element={<ModuleRoute module="data_pipeline" />}>
              <Route path="/migrate" element={<PrivateRoute><MigrationPage /></PrivateRoute>} />
              <Route path="/add-transform-data" element={<PrivateRoute><MigrationWizardPage /></PrivateRoute>} />
            </Route>
            <Route element={<ModuleRoute module="camera" />}>
              <Route path="/ar-detection" element={<PrivateRoute><ARDetectionPage /></PrivateRoute>} />
              <Route
                path="/model-training"
                element={
                  <PrivateRoute>
                    <RoleRoute roles={['super_admin']}>
                      <ModelTrainingPage />
                    </RoleRoute>
                  </PrivateRoute>
                }
              />
            </Route>
            <Route element={<ModuleRoute module="hydro" />}>
              <Route
                path="/hydroponic-system"
                element={
                  <PrivateRoute>
                    <HydroponicSystemPage />
                  </PrivateRoute>
                }
              />
              <Route path="/hydro-devices" element={<HydroponicDevicePage />} />
              <Route path="/hydro-devices/new-device" element={<HydroponicDevicePage />} />
              <Route path="/hydro-devices/:id" element={<HydroponicDevicePage />} />

              <Route
                path="/dashboard/batches"
                element={
                  <PrivateRoute>
                    <PlantBatchPage />
                  </PrivateRoute>
                }
              />

              <Route
                path="/dashboard/batches/new"
                element={
                  <PrivateRoute>
                    <PlantBatchPage />
                  </PrivateRoute>
                }
              />

              <Route
                path="/dashboard/batches/:id"
                element={
                  <PrivateRoute>
                    <PlantBatchPage />
                  </PrivateRoute>
                }
              />
            </Route>
            <Route
              path="/scheduler-health"
              element={
                <PrivateRoute>
                  <RoleRoute permission="tenant.admin">
                    <SchedulerPage />
                  </RoleRoute>
                </PrivateRoute>
              }
            />

            <Route element={<ModuleRoute module="billiard" />}>
              <Route path="/billiard" element={<PrivateRoute><BilliardTablesPage /></PrivateRoute>} />
            
              <Route path="/billiard/sessions" element={<PrivateRoute><RoleRoute permission="billiard.manage"><BilliardSessionsPage /></RoleRoute></PrivateRoute>} />
              <Route path="/billiard/sessions/:sessionId" element={<PrivateRoute><BilliardSessionPage /></PrivateRoute>} />
              <Route path="/billiard/reports" element={<PrivateRoute><RoleRoute permission="billiard.manage"><BilliardReportsPage /></RoleRoute></PrivateRoute>} />
              <Route path="/billiard/pricing-rules" element={<PrivateRoute><RoleRoute permission="billiard.manage"><BilliardPricingRulesPage /></RoleRoute></PrivateRoute>} />
              <Route path="/billiard/packages" element={<PrivateRoute><RoleRoute permission="billiard.manage"><BilliardPackagesPage /></RoleRoute></PrivateRoute>} />
              <Route path="/billiard/controllers" element={<PrivateRoute><RoleRoute permission="billiard.manage"><BilliardControllersPage /></RoleRoute></PrivateRoute>} />
              <Route path="/billiard/shifts" element={<PrivateRoute><BilliardShiftsPage /></PrivateRoute>} />
              <Route path="/billiard/bank-inbox" element={<PrivateRoute><RoleRoute permission="billiard.manage"><BilliardBankInboxPage /></RoleRoute></PrivateRoute>} />
              <Route path="/billiard/bank-account" element={<PrivateRoute><RoleRoute permission="billiard.manage"><BilliardBankAccountPage /></RoleRoute></PrivateRoute>} />
            </Route>

          </Route>

          {/* Catch-all fallback */}
          <Route path="*" element={<Outlet />} />
        </Routes>
      </Suspense>

      {/* 🔥 GLOBAL LOGIN MODAL */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
      />
    </>
  );
}

export default App;
