import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";

const SHA256_ABC =
  "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

describe("Browser Hash Generator", () => {
  it("updates a text digest and verifies a known checksum", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole("textbox", { name: "Text" }), "abc");

    const output = screen.getByRole("textbox", {
      name: "SHA-256 hash (hex)",
    });
    await waitFor(() => expect(output).toHaveValue(SHA256_ABC));

    await user.type(
      screen.getByRole("textbox", {
        name: "Verify checksum",
      }),
      SHA256_ABC,
    );
    expect(screen.getByText("Match")).toBeInTheDocument();

    await user.click(
      screen.getByRole("checkbox", { name: "Uppercase HEX" }),
    );
    expect(output).toHaveValue(SHA256_ABC.toUpperCase());
  });

  it("honours algorithm, encoding, and line-ending controls", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Algorithm" }),
      "SHA-1",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Encoding" }),
      "base64",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Line endings" }),
      "crlf",
    );
    await user.type(
      screen.getByRole("textbox", { name: "Text" }),
      "first{enter}second",
    );

    await waitFor(() =>
      expect(
        screen.getByRole("textbox", { name: "SHA-1 hash (Base64)" }),
      ).not.toHaveValue(""),
    );
    expect(
      screen.getByRole("checkbox", { name: "Uppercase HEX" }),
    ).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Line endings" })).toHaveValue(
      "crlf",
    );
  });
});
