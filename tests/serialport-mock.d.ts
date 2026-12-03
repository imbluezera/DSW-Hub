// binding-mock 10.2.2 publishes declarations but omits its types export condition.
// Reuse those original declarations; no production API or mock implementation is added.
declare module "@serialport/binding-mock" {
  export const MockBinding: import("../node_modules/@serialport/binding-mock/dist/index").MockBindingInterface & {
    list(): Promise<import("../src/shared/workshop").PortInfo[]>;
  };
}
