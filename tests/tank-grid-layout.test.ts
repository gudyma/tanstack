import { expect, test } from "bun:test";
import { getTankGridLayout } from "../src/components/tank.types";
test("tank grid layout: positions, fallback, numeric strings", () => {
  expect(getTankGridLayout([{row:1,column:3},{row:2,column:1}] as any)).toEqual({rows:2,cols:3,positioned:true});
  expect(getTankGridLayout([{row:1,column:3},{row:null,column:1}] as any)).toEqual({rows:2,cols:1,positioned:false});
  expect(getTankGridLayout(Array(5).fill({}) as any)).toEqual({rows:2,cols:3,positioned:false});
  expect(getTankGridLayout([{row:"2",column:"2"}] as any)).toEqual({rows:2,cols:2,positioned:true});
});
