(function () {
    try {
        const theme = localStorage.getItem("siteTheme") === "dark" ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", theme);
    } catch {
        document.documentElement.setAttribute("data-theme", "light");
    }
})();
