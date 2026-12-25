import { PageTopBar } from "@/components/shell/page-header";
import { VehicleLoading, VehicleLoadingButtons } from "@/components/vehicles/vehicle-loading";

export default function VehicleDetailLoading() {
  return <VehicleLoading bar={<PageTopBar parent={{ href: "/vehicles", label: "Vehicles" }} actions={<VehicleLoadingButtons />} />} />;
}
