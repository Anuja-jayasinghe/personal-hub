import { IfCan } from "@/components/shared/if-can";
import { StillAdd } from "@/components/shared/last-shown";
import { PageHeader } from "@/components/shell/page-header";
import { AddVehicleButton } from "@/components/vehicles/vehicle-form-sheet";
import { VehiclesGridLoading } from "@/components/vehicles/vehicles-loading";
import "./vehicle-grid.css";

/** While the vehicles are read: the title, its button and the cards in their own places. */
export default function VehiclesLoading() {
  return (
    <>
      <PageHeader
        title="Vehicles"
        actions={
          <IfCan need={[{ area: "vehicles", level: "edit" }]}>
            <StillAdd list="vehicles">
              <AddVehicleButton />
            </StillAdd>
          </IfCan>
        }
      />
      <VehiclesGridLoading />
    </>
  );
}
