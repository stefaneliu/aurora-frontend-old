import React from "react";
import { act, render, fireEvent } from "@testing-library/react";
import { useSelector, useDispatch } from "react-redux";
import { editServer } from "../redux/actions/servers";
import { v1AuthRequest } from "../utils/api";
import ServerEditor from "./ServerEditor";

jest.mock("react-redux", () => ({ useSelector: jest.fn(), useDispatch: jest.fn() }));
jest.mock("../redux/actions/servers", () => ({ editServer: jest.fn() }));
jest.mock("../utils/api", () => ({ v1AuthRequest: jest.fn() }));
jest.mock("./Modals/Modal", () => ({ children }) => children);
jest.mock("../icons", () => ({ TwoDotIcon: () => null }));
jest.mock("@windmill/react-ui", () => ({
  ModalHeader: "header", ModalBody: "main", ModalFooter: "footer",
  Label: "label", Input: ({ valid, ...props }) => require("react").createElement("input", props),
  Button: "button"
}));

async function editor(fields, aliases = ["alpha", "beta"]) {
  useDispatch.mockReturnValue(jest.fn());
  useSelector.mockReturnValue({server: {id: 7, name: "demo", address: "test.invalid",
    ansible_user: "root", ansible_name: "demo", ...fields}});
  v1AuthRequest.mockResolvedValue({data: aliases});
  let ui;
  await act(async () => { ui = render(<ServerEditor isModalOpen setIsModalOpen={jest.fn()} />); });
  return { select: ui.container.querySelector("select"), save: ui.getByText("修改") };
}

test("password to named key clears the stored password", async () => {
  const { select, save } = await editor({ssh_password: "masked"});
  expect(select.value).toBe("password");
  fireEvent.change(select, {target: {value: "file:beta"}});
  fireEvent.click(save);
  expect(editServer).toHaveBeenCalledWith(7, expect.objectContaining({ssh_key_name:"beta", ssh_password:null}));
});

test("existing alias survives editing and password mode needs a value", async () => {
  const { select, save } = await editor({ssh_key_name: "alpha"});
  expect(select.value).toBe("file:alpha");
  fireEvent.change(select, {target: {value: "password"}});
  expect(save.disabled).toBe(true);
  fireEvent.change(select, {target: {value: "key"}});
  fireEvent.click(save);
  expect(editServer).toHaveBeenCalledWith(7, expect.objectContaining({ssh_key_name:null, ssh_password:null}));
});

test("missing alias never silently becomes the shared key", async () => {
  const { select, save } = await editor({ssh_key_name:"gone"});
  expect(select.value).toBe("file:gone");
  expect(save.disabled).toBe(true);
});
