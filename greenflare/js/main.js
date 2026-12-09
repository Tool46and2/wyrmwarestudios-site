"use strict";
/*
    Project: GreenFlare Escape From Tarkov Companion App Landing Page
    File: main.js
    Author: Jonathan Alvarez
    Date: December 2026
    Description: scripting for GreenFlare site: tabs, carousel, mobile menu, themes, contact form (Web3Forms)
                 and protected email links. Shared by index.html and privacy.html, so each feature
                 only runs if its section is on the page.
*/

$(function (){
    //protected email link: builds the address from data attributes so it never appears in the HTML source
    $(".email-link").each(function (){
        const address = $(this).data("user") + "@" + $(this).data("domain");
        $(this).attr("href", "mailto:" + address).text(address);
    });

    //turns features tab list into jquery UI tabs (home page only)
    if ($("#feature-tabs").length){
        //all tab panels live on this page. jQuery UI checks each link's href to decide that,
        //so this keeps it from loading a "remote" panel once the hrefs are removed below
        $.widget("ui.tabs", $.ui.tabs, {
            _isLocal: function (){
                return true;
            }
        });

        $("#feature-tabs").tabs();

        //jQuery UI makes each <li> the focusable tab, so the link inside it is a second,
        //nested control (fails WCAG). The links are only needed without JavaScript,
        //so drop their href once the tabs are running
        $("#feature-tabs .ui-tabs-anchor").removeAttr("href");
    }

    //turns screens list into a slick carousel (home page only)
    if ($(".screen-carousel").length){
        //Slick's centerMode can mark a visible slide aria-hidden while leaving it focusable.
        //Slides hold no controls, so keep them out of the tab order and hide only the
        //slides that are actually off screen
        $(".screen-carousel").on("init reInit afterChange setPosition", function (){
            $(this).find(".slick-slide").each(function (){
                $(this)
                    .attr("tabindex", "-1")
                    .attr("aria-hidden", String(!$(this).hasClass("slick-active")));
            });
        });

        $(".screen-carousel").slick({
            slidesToShow: 3,
            centerMode: true,
            centerPadding: "0px",
            dots: true,
            arrows: true,
            infinite: true,
            speed: 400,
            //fewer slides on smaller screens. Slick applies a breakpoint when the window
            //is narrower than it, so 1025 = "1024px and below", 601 = "600px and below"
            responsive: [
                {
                    breakpoint: 1025,
                    settings: {
                        slidesToShow: 2
                    }
                },
                {
                    //one slide, no arrows on phones (swipe and dots still work)
                    breakpoint: 601,
                    settings: {
                        slidesToShow: 1,
                        arrows: false
                    }
                }
            ]
        });
    }

    //mobile menu: hamburger button opens and closes the main nav at 768px and below
    const $header = $(".site-header");
    const $navToggle = $(".nav-toggle");
    const $mainNav = $(".main-nav");
    const desktopNav = window.matchMedia("(min-width: 769px)");

    //tells the CSS the toggle works, so it can collapse the nav (without JS the links stay visible)
    $header.addClass("nav-ready");

    function setMenuOpen(isOpen){
        $mainNav.toggleClass("is-open", isOpen);
        $navToggle.attr("aria-expanded", String(isOpen));
    }

    $navToggle.on("click", function (){
        setMenuOpen($navToggle.attr("aria-expanded") !== "true");
    });

    //close after choosing a link
    $mainNav.on("click", "a", function (){
        setMenuOpen(false);
    });

    //Escape closes the menu and puts focus back on the button
    $(document).on("keydown", function (event){
        if (event.key === "Escape" && $mainNav.hasClass("is-open")){
            setMenuOpen(false);
            $navToggle.trigger("focus");
        }
    });

    //close if the screen grows past the mobile breakpoint
    desktopNav.addEventListener("change", function (event){
        if (event.matches){
            setMenuOpen(false);
        }
    });

    //themes: load theme cards from local JSON file with AJAX
    const themesPerPage = 3;
    let allThemes = [];
    let shownCount = 0;

    //builds theme card
    function addThemeCard(theme){
        const $card = $("<article>", {"class": "theme-card"});

        $("<img>", {
            src: theme.image,
            alt: theme.alt
        }).attr({width: 900, height: 414, loading: "lazy"}).appendTo($card);

        const $body = $("<div>", {"class": "theme-card-body"}).appendTo($card);
        $("<h3>").text(theme.name).appendTo($body);
        $("<span>", {"class": "theme-tag"}).text(theme.style).appendTo($body);
        $("<p>").text(theme.description).appendTo($body);

        $("#theme-list").append($card);
    }

    //shows more themes and updates count of themes shown out of 10
    function showMoreThemes(){
        const nextBatch = allThemes.slice(shownCount, shownCount + themesPerPage);

        nextBatch.forEach(addThemeCard);
        shownCount += nextBatch.length;

        $("#theme-count").text("Showing " + shownCount + " of " + allThemes.length);

        if (shownCount >= allThemes.length){
            $("#load-more").prop("hidden", true);
        }
    }

    //request themes.json (home page only)
    if ($("#theme-list").length){
        $.getJSON("data/themes.json")
            .done(function (data){
                allThemes = data.themes;
                showMoreThemes();
            })
            .fail(function(){
                $("#theme-error").prop("hidden", false);
                $("#load-more").prop("hidden", true);
            });
    }

    $("#load-more").on("click", showMoreThemes);

    //Contact section: send form to Web3Forms with ajax (no page redirect)
    const formMessages = {
        sending: "Sending...",
        success: "Message received. Thanks for the intel.",
        error: "Something went wrong. Please try again in a moment."
    };

    //shows a success or error message in the status area
    function showFormStatus(message, state){
        $("#form-status")
            .removeClass("is-success is-error")
            .addClass(state)
            .text(message);
    }

    //hCaptcha tokens only work once, so reset the widget after every attempt
    function resetCaptcha(){
        if (window.hcaptcha && typeof window.hcaptcha.reset === "function"){
            try {
                window.hcaptcha.reset();
            } catch (err) {
                //widget not rendered (e.g. blocked by an extension), nothing to reset
            }
        }
    }

    //runs only after the browser's required-field checks pass
    $("#contact-form").on("submit", function (event){
        event.preventDefault();

        const $form = $(this);
        const $button = $form.find("button[type='submit']");
        const buttonText = $button.text();

        //honeypot: people never see this box, so if it's checked it's a bot
        if ($form.find("input[name='botcheck']").is(":checked")){
            return;
        }

        //turn the form fields into a plain object for JSON
        const formData = {};
        $.each($form.serializeArray(), function (i, field){
            formData[field.name] = field.value;
        });

        //sending state
        $button.prop("disabled", true).text(formMessages.sending);
        showFormStatus("", "");

        $.ajax({
            url: $form.attr("action"),
            method: "POST",
            contentType: "application/json",
            dataType: "json",
            data: JSON.stringify(formData)
        })
            .done(function (response){
                if (response.success){
                    showFormStatus(formMessages.success, "is-success");
                    $form[0].reset();
                } else {
                    showFormStatus(formMessages.error, "is-error");
                }
            })
            .fail(function (){
                //keep what the user typed so they can try again
                showFormStatus(formMessages.error, "is-error");
            })
            .always(function (){
                $button.prop("disabled", false).text(buttonText);
                resetCaptcha();
            });
    });
});