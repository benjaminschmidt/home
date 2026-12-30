import { afterEach, describe, expect, test, vi } from "vitest";
import { downloadJson } from "@/shared/lib/downloadJson.ts";

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe("downloadJson", () => {
	test("downloads the data as a JSON file and releases the URL", async () => {
		// given
		const createObjectURL = vi.fn((_blob: Blob) => "blob:test");
		const revokeObjectURL = vi.fn();
		vi.stubGlobal(
			"URL",
			Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL }),
		);
		const clickedLinks: { href: string; download: string }[] = [];
		vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
			this: HTMLAnchorElement,
		) {
			clickedLinks.push({ href: this.href, download: this.download });
		});
		const data = { name: "Crème brûlée", labels: ["Dessert"] };

		// when
		downloadJson("Crème brûlée.json", data);

		// then
		expect(clickedLinks).toEqual([
			{ href: "blob:test", download: "Crème brûlée.json" },
		]);
		const blob = createObjectURL.mock.calls[0]?.[0];
		expect(blob?.type).toBe("application/json");
		expect(JSON.parse((await blob?.text()) ?? "")).toEqual(data);
		expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:test");
	});
});
