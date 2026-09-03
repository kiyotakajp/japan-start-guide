document.addEventListener("DOMContentLoaded", function () {
    const serviceButtons = document.querySelectorAll("[data-service-target]");
    const serviceCards = document.querySelectorAll("[data-service-card]");
    const servicePanels = document.querySelectorAll("[data-service-panel]");

    function showService(serviceId, shouldScroll) {
        const targetPanel = document.querySelector('[data-service-panel="' + serviceId + '"]');
        const isAlreadyOpen = targetPanel && !targetPanel.classList.contains("hidden-content");

        serviceCards.forEach(function (card) {
            card.classList.remove("active");
        });

        servicePanels.forEach(function (panel) {
            panel.classList.add("hidden-content");
        });
        serviceButtons.forEach(function (button) { button.setAttribute("aria-expanded", "false"); });

        if (isAlreadyOpen) {
            return;
        }

        serviceCards.forEach(function (card) {
            card.classList.toggle("active", card.getAttribute("data-service-card") === serviceId);
        });

        if (targetPanel) {
            targetPanel.classList.remove("hidden-content");
            document.querySelector('[data-service-target="' + serviceId + '"]')?.setAttribute("aria-expanded", "true");
        }

        if (shouldScroll && targetPanel) {
            targetPanel.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }

    serviceButtons.forEach(function (button) {
        const id = button.getAttribute("data-service-target");
        const panel = document.querySelector('[data-service-panel="' + id + '"]');
        if (panel) { panel.id = `service-details-${id}`; button.setAttribute("aria-controls", panel.id); }
        button.setAttribute("aria-expanded", "false");
        button.addEventListener("click", function () {
            const serviceId = button.getAttribute("data-service-target");
            showService(serviceId, true);
        });
    });


    const formLinks = document.querySelectorAll("[data-service-form-link]");
    const requestFormSection = document.getElementById("serviceRequestForm");
    const requestForm = document.getElementById("serviceRequestFormElement");
    const requestStatus = document.getElementById("serviceRequestStatus");

    function getText(key) {
        return window.appI18n ? window.appI18n.t(key) : key;
    }

    function openRequestForm(shouldScroll) {
        if (!requestFormSection) {
            return;
        }

        requestFormSection.classList.remove("hidden-content");

        if (shouldScroll) {
            requestFormSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    }

    formLinks.forEach(function (link) {
        link.addEventListener("click", function (event) {
            if (!requestFormSection) {
                return;
            }

            event.preventDefault();
            openRequestForm(true);
        });
    });

    if (window.location.hash === "#serviceRequestForm") {
        openRequestForm(false);
    }

    if (requestForm) {
        requestForm.addEventListener("submit", function (event) {
            event.preventDefault();

            const nameInput = document.getElementById("serviceRequestName");
            const methodInput = document.getElementById("serviceRequestMethod");
            const contactInput = document.getElementById("serviceRequestContact");
            const questionInput = document.getElementById("serviceRequestQuestion");

            const requestData = {
                name: nameInput ? nameInput.value.trim() : "",
                method: methodInput ? methodInput.value.trim() : "",
                contact: contactInput ? contactInput.value.trim() : "",
                question: questionInput ? questionInput.value.trim() : "",
                createdAt: new Date().toISOString()
            };

            if (!requestData.name || !requestData.method || !requestData.contact || !requestData.question) {
                if (requestStatus) {
                    requestStatus.textContent = getText("serviceRequestStatusNeed");
                    requestStatus.classList.remove("success");
                }
                return;
            }

            localStorage.setItem("jsgServiceRequestDraft", JSON.stringify(requestData));

            const emailBody = [
                getText("serviceRequestEmailName") + ": " + requestData.name,
                getText("serviceRequestEmailMethod") + ": " + requestData.method,
                getText("serviceRequestEmailContact") + ": " + requestData.contact,
                "",
                getText("serviceRequestEmailQuestion") + ":",
                requestData.question
            ].join("\n");

            const mailtoUrl = "mailto:khek.khek123@gmail.com"
                + "?subject=" + encodeURIComponent(getText("serviceRequestEmailSubject"))
                + "&body=" + encodeURIComponent(emailBody);

            if (requestStatus) {
                requestStatus.textContent = getText("serviceRequestStatusOpeningEmail");
                requestStatus.classList.add("success");
            }

            window.location.href = mailtoUrl;
        });
    }

});
