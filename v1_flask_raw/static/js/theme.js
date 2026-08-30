(function () {

    const savedTheme =
        localStorage.getItem("theme");

    if (savedTheme === "dark") {
        document.documentElement.classList.add("dark");
    }

    window.toggleTheme = function () {

        const html =
            document.documentElement;

        html.classList.toggle("dark");

        const theme =
            html.classList.contains("dark")
                ? "dark"
                : "light";

        localStorage.setItem(
            "theme",
            theme
        );
    };

})();