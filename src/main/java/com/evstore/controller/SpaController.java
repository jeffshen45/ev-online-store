
package com.evstore.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    // Forward React application routes to its entry HTML file.
    @GetMapping({
            "/",
            "/login",
            "/register",
            "/vehicles",
            "/vehicles/new",
            "/vehicles/compare",
            "/vehicles/{id}",
            "/cart",
            "/checkout",
            "/purchases",
            "/testdrive",
            "/loan-calculator",
            "/admin/inventory",
            "/admin/reports"
    })
    public String forwardToReact() {

        return "forward:/index.html";

    }
}
